const { Conversation, Message, User } = require('../models');

exports.getConversations = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const all = await Conversation.find({});
    const userConvs = all.filter(c => Array.isArray(c.participants) && c.participants.includes(userId));

    res.json({
      success: true,
      conversations: userConvs
    });
  } catch (err) {
    next(err);
  }
};

exports.getOrCreateConversation = async (req, res, next) => {
  try {
    const { recipientId, bloodRequestId } = req.body;
    const currentUserId = req.user._id || req.user.id;

    if (!recipientId) {
      return res.status(400).json({ success: false, message: 'Please provide recipientId.' });
    }

    const all = await Conversation.find({});
    let conv = all.find(c =>
      c.participants.includes(currentUserId) &&
      c.participants.includes(recipientId) &&
      (!bloodRequestId || c.bloodRequestId === bloodRequestId)
    );

    if (!conv) {
      const recipient = await User.findById(recipientId);
      conv = await Conversation.create({
        participants: [currentUserId, recipientId],
        participantDetails: [
          { id: currentUserId, name: req.user.name, role: req.user.role },
          { id: recipientId, name: recipient ? recipient.name : 'User', role: recipient ? recipient.role : 'donor' }
        ],
        bloodRequestId: bloodRequestId || null,
        lastMessage: 'Conversation initiated',
        lastMessageAt: new Date().toISOString(),
        unreadCounts: { [recipientId]: 0, [currentUserId]: 0 }
      });
    }

    res.json({ success: true, conversation: conv });
  } catch (err) {
    next(err);
  }
};

exports.getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const messages = await Message.find({ conversationId });
    res.json({
      success: true,
      count: messages.length,
      messages: messages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
    });
  } catch (err) {
    next(err);
  }
};

exports.sendMessage = async (req, res, next) => {
  try {
    const { conversationId, content, recipientId } = req.body;
    if (!conversationId || !content) {
      return res.status(400).json({ success: false, message: 'conversationId and content are required.' });
    }

    const currentUserId = req.user._id || req.user.id;
    const message = await Message.create({
      conversationId,
      senderId: currentUserId,
      senderName: req.user.name,
      recipientId: recipientId || '',
      content,
      isRead: false,
      createdAt: new Date().toISOString()
    });

    const conv = await Conversation.findById(conversationId);
    if (conv) {
      conv.lastMessage = content;
      conv.lastMessageAt = new Date().toISOString();
      await conv.save();
    }

    // Socket emit if available
    const io = req.app.get('io');
    if (io) {
      io.to(`conversation_${conversationId}`).emit('new_chat_message', message);
    }

    res.status(201).json({
      success: true,
      message
    });
  } catch (err) {
    next(err);
  }
};
