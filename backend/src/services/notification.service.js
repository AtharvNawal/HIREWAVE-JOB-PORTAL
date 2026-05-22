const Notification = require('../models/notification.model');

const emitToUser = (io, userId, event, payload) => {
    if (io && userId) {
        io.to(userId.toString()).emit(event, payload);
    }
};

const createNotification = async ({ io, recipient, title, message, type = 'system', channel = 'in_app', metadata = {} }) => {
    const notification = await Notification.create({
        recipient,
        title,
        message,
        type,
        channel,
        metadata
    });

    emitToUser(io, recipient, 'notification:new', notification);
    return notification;
};

module.exports = {
    createNotification,
    emitToUser
};
