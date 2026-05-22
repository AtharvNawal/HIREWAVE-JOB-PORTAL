/**
 * Resume Parser – Node.js Wrapper
 * ================================
 * Saves the uploaded buffer to a temp file, shells out to the
 * Python resume_parser.py script, and returns the parsed JSON.
 *
 * This approach gives us the power of Python's PDF/DOCX libraries
 * while keeping the rest of the backend in Node/Express.
 */

const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');

// Resolve paths for the Python parser script.
const PARSERS_DIR = __dirname;
const PYTHON_BIN = process.env.PYTHON_BIN || 'python3';
const PARSER_SCRIPT = path.join(PARSERS_DIR, 'resume_parser.py');

/**
 * Parse a resume buffer and return structured data.
 * @param {Buffer} fileBuffer  – raw file bytes from multer
 * @param {string} mimeType    – MIME type of the uploaded file
 * @returns {Promise<object>}  – parsed resume fields
 */
const parseResume = (fileBuffer, mimeType = 'application/pdf') => {
    return new Promise((resolve, reject) => {
        // 1. Write buffer to a temp file so Python can read it
        const tmpName = `hirewave_resume_${crypto.randomBytes(6).toString('hex')}${mimeType.includes('pdf') ? '.pdf' : '.docx'}`;
        const tmpPath = path.join(os.tmpdir(), tmpName);

        fs.writeFileSync(tmpPath, fileBuffer);

        // 2. Spawn the Python parser
        execFile(
            PYTHON_BIN,
            [PARSER_SCRIPT, tmpPath, mimeType],
            { timeout: 30000, maxBuffer: 5 * 1024 * 1024 },
            (error, stdout, stderr) => {
                // 3. Clean up temp file regardless of outcome
                try { fs.unlinkSync(tmpPath); } catch { /* ignore */ }

                if (error) {
                    console.error('[Resume Parser] Python process error:', error.message);
                    if (stderr) console.error('[Resume Parser] stderr:', stderr);
                    return reject(new Error('Resume parsing failed. Please try a different file or fill the form manually.'));
                }

                try {
                    const result = JSON.parse(stdout);

                    if (result.error) {
                        console.error('[Resume Parser] Parser returned error:', result.error);
                        return reject(new Error(result.error));
                    }

                    resolve(result);
                } catch (parseErr) {
                    console.error('[Resume Parser] Could not parse JSON output:', stdout?.slice(0, 200));
                    reject(new Error('Resume parsing produced invalid output. Please fill the form manually.'));
                }
            }
        );
    });
};

module.exports = { parseResume };
