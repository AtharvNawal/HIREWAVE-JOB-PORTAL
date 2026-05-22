const Notification = require('../models/notification.model');

exports.getMyNotifications = async (req, res, next) => {
    try {
        const limit = Math.min(Number(req.query.limit) || 20, 50);
        const notifications = await Notification.find({ recipient: req.user.id })
            .sort('-createdAt')
            .limit(limit);

        res.status(200).json({
            status: 'success',
            results: notifications.length,
            data: { notifications }
        });
    } catch (error) {
        next(error);
    }
};

exports.markAllRead = async (req, res, next) => {
    try {
        await Notification.updateMany({ recipient: req.user.id, isRead: false }, { isRead: true });
        res.status(200).json({ status: 'success', message: 'Notifications marked as read.' });
    } catch (error) {
        next(error);
    }
};

exports.markRead = async (req, res, next) => {
    try {
        const { id } = req.params;
        const notif = await Notification.findOneAndUpdate({ _id: id, recipient: req.user.id }, { isRead: true }, { new: true });
        if (!notif) return res.status(404).json({ status: 'fail', message: 'Notification not found' });
        res.status(200).json({ status: 'success', data: { notification: notif } });
    } catch (error) {
        next(error);
    }
};
