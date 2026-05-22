const sendWhatsAppMessage = async ({ to, template, body }) => {
    const provider = process.env.WHATSAPP_PROVIDER || 'disabled';

    if (provider === 'disabled') {
        return {
            skipped: true,
            reason: 'WhatsApp provider is disabled. Set WHATSAPP_PROVIDER=twilio or meta to enable.',
            to,
            template,
            body
        };
    }

    if (provider === 'twilio') {
        // Production hook: initialize Twilio client with TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN.
        return { queued: true, provider, to, template };
    }

    if (provider === 'meta') {
        // Production hook: call Meta Cloud API with META_WHATSAPP_TOKEN and META_PHONE_NUMBER_ID.
        return { queued: true, provider, to, template };
    }

    return { skipped: true, reason: `Unsupported WhatsApp provider: ${provider}` };
};

module.exports = {
    sendWhatsAppMessage
};
