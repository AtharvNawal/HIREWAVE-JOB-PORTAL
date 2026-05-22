#!/usr/bin/env python3
"""
HireWave Resume Parser (Python)
================================
Receives a file path and mime type via CLI args.
Extracts structured data and prints JSON to stdout.
Called by the Node.js resumeParser.js wrapper.
"""

import sys
import os
import re
import json
import shutil
import subprocess
from zipfile import ZipFile
from xml.etree import ElementTree as ET


WORD_NAMESPACE = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}

SECTION_PATTERNS = {
    "summary": r"^(summary|professional summary|profile|objective|about me)\b",
    "experience": r"^(experience|work experience|professional experience|employment history|internship(?:s)?)\b",
    "education": r"^(education|academic background|academics)\b",
    "skills": r"^(skills|technical skills|core competencies|competencies)\b",
    "projects": r"^(projects?|project experience)\b",
    "certifications": r"^(certifications?|certificates?)\b",
    "achievements": r"^(achievements?|awards?)\b",
    "languages": r"^(languages?)\b",
    "links": r"^(links?|social links|profiles?)\b",
    "contact": r"^(contact|personal details?|personal information)\b",
}


def normalize_lines(text: str) -> list[str]:
    return [line.strip() for line in text.replace("\r", "\n").split("\n") if line.strip()]


def uniq(items: list[str]) -> list[str]:
    seen = set()
    output = []
    for item in items:
        if item and item not in seen:
            seen.add(item)
            output.append(item)
    return output


def tokenize_text(text: str) -> list[str]:
    return [token.lower() for token in re.findall(r"[A-Za-z0-9+.#-]{2,}", str(text or ""))]


def is_section_heading(line: str) -> bool:
    cleaned = re.sub(r"[\s:·•\-–—]+$", "", line.strip())
    if not cleaned:
        return False

    if any(re.match(pattern, cleaned, re.IGNORECASE) for pattern in SECTION_PATTERNS.values()):
        return True

    words = cleaned.split()
    return len(words) <= 5 and cleaned.isupper() and len(cleaned) >= 4

# ---------------------------------------------------------------------------
# PDF extraction
# ---------------------------------------------------------------------------
def extract_text_from_pdf(file_path: str) -> str:
    """Extract all text from a PDF file using available local readers."""

    def extract_with_pypdf2() -> str:
        from importlib import import_module

        pdf_module = import_module("PyPDF2")
        PdfReader = pdf_module.PdfReader

        reader = PdfReader(file_path, strict=False)
        pages_text = []
        for page in reader.pages:
            text = page.extract_text() or ""
            if text.strip():
                pages_text.append(text)
        return "\n".join(pages_text)

    def extract_with_pdftotext() -> str:
        if not shutil.which("pdftotext"):
            return ""

        output_path = f"{file_path}.txt"
        try:
            subprocess.run(
                ["pdftotext", "-layout", file_path, output_path],
                check=True,
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
            )
            with open(output_path, "r", encoding="utf-8", errors="ignore") as handle:
                return handle.read()
        finally:
            try:
                os.remove(output_path)
            except OSError:
                pass

    for extractor in (extract_with_pypdf2, extract_with_pdftotext):
        try:
            text = extractor()
            if text and text.strip():
                return text
        except Exception:
            continue

    raise RuntimeError("Could not extract text from the PDF. The file may be scanned or corrupted.")


# ---------------------------------------------------------------------------
# DOCX extraction
# ---------------------------------------------------------------------------
def extract_text_from_docx(file_path: str) -> str:
    """Extract all text from a DOCX file using the XML inside the zip archive."""
    try:
        with ZipFile(file_path) as archive:
            with archive.open("word/document.xml") as document_xml:
                tree = ET.fromstring(document_xml.read())
    except Exception as exc:
        raise RuntimeError(f"Could not read DOCX content: {exc}") from exc

    paragraphs: list[str] = []
    for paragraph in tree.findall(".//w:p", WORD_NAMESPACE):
        texts = [node.text for node in paragraph.findall(".//w:t", WORD_NAMESPACE) if node.text]
        paragraph_text = "".join(texts).strip()
        if paragraph_text:
            paragraphs.append(paragraph_text)
    return "\n".join(paragraphs)


# ---------------------------------------------------------------------------
# Skill bank for detection
# ---------------------------------------------------------------------------
SKILL_BANK = [
    "Teamcenter", "PLM", "React", "Node.js", "Express", "MongoDB",
    "JavaScript", "TypeScript", "Java", "Python", "SQL", "REST",
    "AWS", "Docker", "Git", "HTML", "CSS", "Tailwind", "Testing",
    "Automation", "C++", "C#", "CAD", "NX", "SolidWorks", "Agile",
    "Angular", "Vue", "Next.js", "Redis", "PostgreSQL", "MySQL",
    "Flask", "Django", "Spring Boot", "Kubernetes", "CI/CD",
    "Machine Learning", "Data Science", "TensorFlow", "PyTorch",
    "Figma", "Adobe XD", "Jira", "Scrum", "Linux", "Bash",
    "GraphQL", "Firebase", "GCP", "Azure", "Terraform",
]


ATS_WEIGHTS = {
    "contact": 18,
    "skills": 28,
    "experience": 18,
    "education": 12,
    "summary": 8,
    "links": 8,
    "projects": 8,
}


# ---------------------------------------------------------------------------
# Field extraction helpers
# ---------------------------------------------------------------------------
def extract_email(text: str) -> str:
    match = re.search(r"[\w.+-]+@[\w.-]+\.\w+", text)
    return match.group(0) if match else ""


def extract_phone(text: str) -> str:
    match = re.search(r"(?:\+?91[\s-]?)?[6-9]\d{9}", text)
    return match.group(0) if match else ""


def extract_url(text: str, domain: str) -> str:
    pattern = rf"(?:https?://)?(?:www\.)?{re.escape(domain)}[\w./?=&%#@:\-]*"
    match = re.search(pattern, text, re.IGNORECASE)
    if not match:
        return ""
    url = match.group(0)
    return url if url.startswith("http") else f"https://{url}"


def extract_labelled_url(text: str, label_pattern: str, excluded_domains: tuple[str, ...] = ()) -> str:
    lines = normalize_lines(text)
    label_regex = re.compile(label_pattern, re.IGNORECASE)

    url_regex = re.compile(r"(?:https?://)?(?:www\.)?[A-Za-z0-9.-]+\.[A-Za-z]{2,}[\w./?=&%#@:\-]*", re.IGNORECASE)

    for line in lines:
        if not label_regex.search(line):
            continue

        for match in url_regex.finditer(line):
            candidate = match.group(0).rstrip(".,;)]")
            if any(domain.lower() in candidate.lower() for domain in excluded_domains):
                continue
            return candidate if candidate.startswith("http") else f"https://{candidate}"

    return ""


def extract_linkedin_url(text: str) -> str:
    labelled = extract_labelled_url(text, r"\blinkedin\b|\blinked\s*in\b")
    if labelled:
        return labelled

    match = re.search(
        r"(?:https?://)?(?:www\.)?(?:linkedin\.com/(?:in|company|school)/[\w\-_%]+(?:/?)|lnkd\.in/[\w\-_%]+)",
        text,
        re.IGNORECASE,
    )
    if not match:
        return ""
    url = match.group(0)
    return url if url.startswith("http") else f"https://{url}"


def extract_portfolio(text: str) -> str:
    labelled = extract_labelled_url(
        text,
        r"\bportfolio\b|\bwebsite\b|\bpersonal\s*website\b|\bweb\s*site\b|\bsite\b",
        excluded_domains=("linkedin", "github", "instagram", "facebook", "twitter", "x.com", "youtube"),
    )
    if labelled:
        return labelled

    match = re.search(
        r"(?:https?://)?(?:www\.)?(?!.*(?:linkedin|github|instagram|facebook|twitter|x\.com|youtube))[A-Za-z0-9.-]+\.[a-z]{2,}[\w./?=&%#@:\-]*",
        text,
        re.IGNORECASE,
    )
    if not match:
        return ""
    url = match.group(0).rstrip(".,;)]")
    return url if url.startswith("http") else f"https://{url}"


def extract_email_candidates(text: str) -> str:
    match = re.search(r"(?:email|e-mail)\s*[:\-]?\s*([\w.+-]+@[\w.-]+\.\w+)", text, re.IGNORECASE)
    if match:
        return match.group(1)
    return extract_email(text)


def extract_phone_candidates(text: str) -> str:
    match = re.search(
        r"(?:phone|mobile|contact|call)\s*[:\-]?\s*(\+?[\d()\-\s]{8,})",
        text,
        re.IGNORECASE,
    )
    if match:
        candidate = re.sub(r"\s+", " ", match.group(1)).strip()
        digits = re.sub(r"\D", "", candidate)
        if 8 <= len(digits) <= 15:
            return candidate
    return extract_phone(text)


def extract_location(text: str) -> str:
    match = re.search(
        r"(?:location|address)\s*[:\-]?\s*([^\n]{3,80})",
        text,
        re.IGNORECASE,
    )
    if match:
        return match.group(1).strip()

    lines = normalize_lines(text)
    for line in lines[:12]:
        candidate = line.strip()
        if re.search(r"@|\d{8,}", candidate):
            continue
        if re.search(
            r"^(summary|profile|objective|experience|education|skills|projects?|certifications?|achievements?|languages?|contact|email|phone)$",
            candidate,
            re.IGNORECASE,
        ):
            continue
        if "," in candidate and 3 <= len(candidate.split()) <= 8:
            return candidate

    return ""


def parse_education_metrics(text: str) -> dict:
    tenth_patterns = [
        r"(?:10th|10\+2|ssc|secondary|matric(?:ulation)?|grade\s*10(?:th)?)\D{0,20}(\d{1,3}(?:\.\d+)?)\s*%",
        r"(?:10th|10\+2|ssc|secondary|matric(?:ulation)?|grade\s*10(?:th)?)\D{0,20}(\d{1,3}(?:\.\d+)?)\b",
    ]
    twelfth_patterns = [
        r"(?:12th|hsc|higher\s*secondary|grade\s*12(?:th)?)\D{0,20}(\d{1,3}(?:\.\d+)?)\s*%",
        r"(?:12th|hsc|higher\s*secondary|grade\s*12(?:th)?)\D{0,20}(\d{1,3}(?:\.\d+)?)\b",
    ]
    gpa_patterns = [
        r"(?:cumulative\s*)?(?:cgpa|gpa|college\s*gpa|grade\s*point\s*average|overall\s*gpa)\s*[:\-–—]?\s*(\d{1,2}(?:\.\d{1,3})?)\s*(?:/\s*(?:10|4|5|7|8|100)|out\s*of\s*(?:10|4|5|7|8|100)|on\s*a\s*(?:10|4|5|7|8|100)\s*point\s*scale|scale\s*(?:10|4|5|7|8|100))?",
        r"(?:cumulative\s*)?(?:cgpa|gpa|college\s*gpa|grade\s*point\s*average|overall\s*gpa)\D{0,30}(\d{1,2}(?:\.\d{1,3})?)",
        # Matches a bare score when it clearly looks like a GPA inside the education section
        r"\b(\d{1,2}(?:\.\d{1,3})?)\b\s*(?:/\s*(?:10|4|5|7|8|100)|out\s*of\s*(?:10|4|5|7|8|100)|scale\s*(?:10|4|5|7|8|100))?",
    ]

    def first_match(patterns: list[str]) -> str:
        for pattern in patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                return match.group(1)
        return ""

    def first_match_in_block(patterns: list[str], block: str) -> str:
        for pattern in patterns:
            match = re.search(pattern, block, re.IGNORECASE)
            if match:
                return match.group(1)
        return ""

    def normalize_number(value: str):
        if not value:
            return ""
        m = re.search(r"\d{1,2}(?:\.\d+)?", value)
        if not m:
            return ""
        try:
            # return numeric string trimmed to max 3 decimals
            return str(round(float(m.group(0)), 3))
        except Exception:
            return m.group(0)

    return {
        "tenthPercentage": first_match(tenth_patterns),
        "twelfthPercentage": first_match(twelfth_patterns),
        "collegeGPA": normalize_number(
            first_match_in_block(gpa_patterns, text)
        ),
    }


def assess_ats_score(text: str, extracted: dict) -> dict:
    """Heuristic ATS-style scoring for resume quality and completeness."""

    def score_bucket(has_value: bool, weight: int) -> int:
        return weight if has_value else 0

    skills = extracted.get("skills") or []
    experience = extracted.get("experience") or []
    education = extracted.get("education") or []
    projects = extracted.get("projects") or []
    summary = str(extracted.get("summary") or "").strip()
    links = extracted.get("links") or {}

    contact_score = sum([
        score_bucket(bool(extracted.get("name")), 6),
        score_bucket(bool(extracted.get("email")), 6),
        score_bucket(bool(extracted.get("phone")), 6),
    ])

    skills_score = 0
    if skills:
        # Reward richer, readable skill sections without overfitting to exact counts.
        skills_score = min(ATS_WEIGHTS["skills"], 8 + min(len(skills), 10) * 2)

    experience_score = 0
    if experience:
        experience_score = min(ATS_WEIGHTS["experience"], 8 + min(len(experience), 5) * 2)

    education_score = 0
    education_metrics = extracted.get("educationMetrics") or {}
    if education or any(education_metrics.get(key) for key in ("tenthPercentage", "twelfthPercentage", "collegeGPA")):
        education_score = ATS_WEIGHTS["education"]

    summary_score = ATS_WEIGHTS["summary"] if len(summary) >= 40 else (4 if summary else 0)

    links_score = 0
    if links.get("linkedin"):
        links_score += 3
    if links.get("github"):
        links_score += 3
    if links.get("portfolio"):
        links_score += 2

    projects_score = 0
    if projects:
        projects_score = min(ATS_WEIGHTS["projects"], 4 + min(len(projects), 4) * 1)

    raw_score = contact_score + skills_score + experience_score + education_score + summary_score + links_score + projects_score
    ats_score = max(0, min(100, int(round(raw_score))))
    strongKeywords = uniq([skill for skill in skills if skill])[:10]
    missingKeywords = [skill for skill in SKILL_BANK if skill not in strongKeywords][:12]

    improvements = []
    if not extracted.get("email"):
        improvements.append("Add a clear email address")
    if not extracted.get("phone"):
        improvements.append("Add a phone number")
    if len(skills) < 5:
        improvements.append("Add more role-relevant skills")
    if not experience:
        improvements.append("Include work experience or internships")
    if not summary:
        improvements.append("Add a short summary/objective")
    if not any(links.values()):
        improvements.append("Add LinkedIn, GitHub, or portfolio links")
    if not projects:
        improvements.append("Add project highlights")

    recommendedAction = "Low Match (Below 50)"
    if ats_score >= 85:
        recommendedAction = "Excellent Match (85–100)"
    elif ats_score >= 70:
        recommendedAction = "Good Match (70–84)"
    elif ats_score >= 50:
        recommendedAction = "Moderate Match (50–69)"

    return {
        "score": ats_score,
        "summary": "Strong resume" if ats_score >= 80 else "Good resume" if ats_score >= 60 else "Needs improvement",
        "improvements": improvements[:4],
        "strongKeywords": strongKeywords,
        "missingKeywords": missingKeywords,
        "breakdown": {
            "contact": contact_score,
            "skills": skills_score,
            "experience": experience_score,
            "education": education_score,
            "summary": summary_score,
            "links": links_score,
            "projects": projects_score,
        },
        "recommendedAction": recommendedAction,
    }


def extract_name(lines: list[str], text: str) -> str:
    for line in lines[:8]:
        candidate = re.sub(r"[^A-Za-z.\-\s]", "", line).strip()
        if not candidate:
            continue
        if re.search(r"@|\d", candidate):
            continue
        if re.search(r"^(resume|curriculum vitae|cv)$", candidate, re.IGNORECASE):
            continue
        if re.search(
            r"^(summary|profile|objective|experience|education|skills|projects?|certifications?|achievements?|languages?|contact|address)$",
            candidate,
            re.IGNORECASE,
        ):
            continue
        parts = candidate.split()
        if 2 <= len(parts) <= 5:
            return candidate
    return ""


def extract_section(lines: list[str], heading_pattern: str, limit: int = 8) -> list[str]:
    heading_regex = re.compile(heading_pattern, re.IGNORECASE)
    start_index = None
    for index, line in enumerate(lines):
        if heading_regex.match(line.strip()):
            start_index = index
            break

    if start_index is None:
        return []

    collected = []
    for line in lines[start_index + 1 :]:
        if is_section_heading(line):
            break
        cleaned = re.sub(r"^[•\-*\u2022]+\s*", "", line).strip()
        if cleaned:
            collected.append(cleaned)
        if len(collected) >= limit:
            break
    return collected


def extract_skills_section(lines: list[str], text: str) -> list[str]:
    section = extract_section(lines, SECTION_PATTERNS["skills"], limit=20)
    if section:
        return [item.strip() for item in re.split(r",|/|\u2022|;|\n", " ".join(section)) if item.strip()]
    return extract_skills(text)


def extract_skills(text: str) -> list[str]:
    found = []
    text_lower = text.lower()
    for skill in SKILL_BANK:
        # Use word boundary for alphanumeric skills, plain search for others
        if re.match(r"^[A-Za-z0-9]", skill) and re.search(r"[A-Za-z0-9]$", skill):
            pattern = rf"\b{re.escape(skill)}\b"
        else:
            pattern = re.escape(skill)
        if re.search(pattern, text_lower, re.IGNORECASE):
            found.append(skill)
    return found


def lines_after_heading(text: str, heading_pattern: str) -> list[str]:
    """
    Find a section heading and return the first few content lines after it.
    heading_pattern can contain | for alternation (e.g. 'certifications|certificates').
    """
    regex = re.compile(
        rf"(?:{heading_pattern})\s*[:\-]?\s*([\s\S]{{0,800}})",
        re.IGNORECASE,
    )
    match = regex.search(text)
    if not match or not match.group(1):
        return []

    raw = match.group(1)
    # Split on newlines, bullet points, and dashes
    lines = re.split(r"\n|•|–|—|- ", raw)
    cleaned = [line.strip() for line in lines if line.strip()]

    # Known section headings that signal we've left the current section
    stop_headings = re.compile(
        r"^(?:experience|education|skills|certifications?|certificates?|"
        r"projects?|achievements?|awards?|interests?|hobbies|languages?|"
        r"references?|summary|objective|work\s*experience|academic|"
        r"personal\s*details?|contact)\s*[:\-]?\s*$",
        re.IGNORECASE,
    )

    result = []
    for line in cleaned[:12]:
        # Stop if we hit a known section heading
        if stop_headings.match(line) and len(result) > 0:
            break
        # Also stop on ALL-CAPS headings (4+ chars)
        if re.match(r"^[A-Z\s]{4,}$", line) and len(result) > 0:
            break
        result.append(line)
    return result[:6]


# ---------------------------------------------------------------------------
# Main extraction pipeline
# ---------------------------------------------------------------------------
def extract_structured_data(text: str) -> dict:
    if not text or not isinstance(text, str):
        extracted = {
            "name": "",
            "headline": "",
            "summary": "",
            "email": "",
            "phone": "",
            "location": "",
            "skills": [],
            "experience": [],
            "education": [],
            "certifications": [],
            "projects": [],
            "achievements": [],
            "languages": [],
            "links": {"linkedin": "", "github": "", "portfolio": ""},
            "atsScore": 0,
            "atsSummary": "No resume text found",
            "atsImprovementTips": ["Upload a readable PDF or DOCX resume"],
        }
        return {"rawText": "", "extracted": extracted, **extracted}

    clean = text.replace("\r", "\n")
    lines = normalize_lines(clean)

    experience = extract_section(lines, SECTION_PATTERNS["experience"])
    education = extract_section(lines, SECTION_PATTERNS["education"])
    education_metrics = parse_education_metrics(clean)
    certifications = extract_section(lines, SECTION_PATTERNS["certifications"])
    projects = extract_section(lines, SECTION_PATTERNS["projects"])
    achievements = extract_section(lines, SECTION_PATTERNS["achievements"])
    languages = extract_section(lines, SECTION_PATTERNS["languages"])
    summary = " ".join(extract_section(lines, SECTION_PATTERNS["summary"], limit=10))
    headline = ""
    if lines:
        for line in lines[1:4]:
            if not is_section_heading(line) and not re.search(r"@|\d{6,}", line):
                headline = line
                break

    extracted = {
        "name": extract_name(lines, clean) or (lines[0] if lines else ""),
        "headline": headline,
        "summary": summary,
        "email": extract_email_candidates(clean),
        "phone": extract_phone_candidates(clean),
        "location": extract_location(clean),
        "address": extract_location(clean),
        "skills": extract_skills_section(lines, clean),
        "experience": experience,
        "education": education,
        "educationMetrics": education_metrics,
        "certifications": certifications,
        "projects": projects,
        "achievements": achievements,
        "languages": languages,
        "links": {
            "linkedin": extract_linkedin_url(clean),
            "github": extract_url(clean, "github.com"),
            "portfolio": extract_portfolio(clean),
        },
    }

    ats = assess_ats_score(clean, extracted)
    extracted["atsScore"] = ats["score"]
    extracted["atsSummary"] = ats["summary"]
    extracted["atsImprovementTips"] = ats["improvements"]
    extracted["atsBreakdown"] = ats["breakdown"]
    extracted["atsStrongKeywords"] = ats["strongKeywords"]
    extracted["atsMissingKeywords"] = ats["missingKeywords"]
    extracted["atsRecommendedAction"] = ats["recommendedAction"]

    return {"rawText": clean, "extracted": extracted, **extracted}


def main():
    """
    CLI entry point.
    Usage: python resume_parser.py <file_path> <mime_type>
    Outputs JSON to stdout.
    """
    if len(sys.argv) < 3:
        print(json.dumps({"error": "Usage: resume_parser.py <file_path> <mime_type>"}))
        sys.exit(1)

    file_path = sys.argv[1]
    mime_type = sys.argv[2]

    if not os.path.isfile(file_path):
        print(json.dumps({"error": f"File not found: {file_path}"}))
        sys.exit(1)

    try:
        if mime_type == "application/pdf":
            text = extract_text_from_pdf(file_path)
        elif mime_type == "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
            text = extract_text_from_docx(file_path)
        else:
            print(json.dumps({"error": f"Unsupported file type: {mime_type}"}))
            sys.exit(1)

        result = extract_structured_data(text)
        print(json.dumps(result, ensure_ascii=False))
    except Exception as e:
        print(json.dumps({"error": str(e)}))
        sys.exit(1)


if __name__ == "__main__":
    main()
