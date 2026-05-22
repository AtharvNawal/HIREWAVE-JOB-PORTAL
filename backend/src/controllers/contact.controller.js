const Contact = require('../models/contact.model');

exports.createContact = async (req, res, next) => {
    try {
        const { name, email, organization, message } = req.body;

        if (!name || !email || !message) {
            return res.status(400).json({ status: 'fail', message: 'Name, email, and message are required.' });
        }

        const contact = await Contact.create({ name, email, organization, message });

        res.status(201).json({
            status: 'success',
            message: 'Thanks for reaching out. We will get back to you soon.',
            data: { contact }
        });
    } catch (error) {
        next(error);
    }
};