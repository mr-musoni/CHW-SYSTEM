const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const db = require('../config/database');

// ============ GET ALL USERS FOR MESSAGING ============
router.get('/users/list', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    
    // Get all users except the current user and exclude admins
    const result = await db.query(
      `SELECT user_id, name, email, role
       FROM users
       WHERE user_id != $1 AND role != 'admin'
       ORDER BY name ASC`,
      [userId]
    );

    res.json({
      success: true,
      users: result.rows
    });

  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users'
    });
  }
});

// ============ GET ALL MESSAGES FOR USER ============
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    
    // Get both sent AND received messages
    const messages = await db.query(
      `SELECT m.message_id,
              m.referral_id,
              m.sender_id,
              m.receiver_id AS recipient_id,
              m.subject,
              m.content,
              m.is_read,
              m.read_at,
              m.created_at,
              m.updated_at,
              COALESCE(u_sender.name, 'Unknown Sender') AS sender_name,
              COALESCE(u_receiver.name, 'Unknown Receiver') AS recipient_name,
              COALESCE(r.referral_number, NULL) AS referral_number,
              COALESCE(p.name, NULL) AS patient_name
       FROM messages m
       LEFT JOIN users u_sender ON m.sender_id = u_sender.user_id
       LEFT JOIN users u_receiver ON m.receiver_id = u_receiver.user_id
       LEFT JOIN referrals r ON m.referral_id = r.referral_id
       LEFT JOIN patients p ON r.patient_id = p.patient_id
       WHERE m.receiver_id = $1 OR m.sender_id = $1
       ORDER BY m.created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      messages: messages.rows
    });

  } catch (error) {
    console.error('Error getting messages:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get messages: ' + error.message
    });
  }
});

// ============ GET SENT MESSAGES ============
router.get('/sent/all', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    
    const messages = await db.query(
      `SELECT m.message_id,
              m.referral_id,
              m.sender_id,
              m.receiver_id,
              m.subject,
              m.content,
              m.is_read,
              m.created_at,
              COALESCE(u_receiver.name, 'Unknown') AS receiver_name,
              u_receiver.user_id,
              COALESCE(r.referral_number, NULL) AS referral_number,
              COALESCE(p.name, NULL) AS patient_name
       FROM messages m
       LEFT JOIN users u_receiver ON m.receiver_id = u_receiver.user_id
       LEFT JOIN referrals r ON m.referral_id = r.referral_id
       LEFT JOIN patients p ON r.patient_id = p.patient_id
       WHERE m.sender_id = $1
       ORDER BY m.created_at DESC`,
      [userId]
    );

    res.json({
      success: true,
      messages: messages.rows
    });

  } catch (error) {
    console.error('Error getting sent messages:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get sent messages'
    });
  }
});

// ============ GET UNREAD COUNT (MUST COME BEFORE PARAMETERIZED ROUTES) ============
router.get('/unread-count', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const result = await db.query(
      `SELECT COUNT(*) as unread_count 
       FROM messages 
       WHERE receiver_id = $1 AND is_read = false`,
      [userId]
    );

    res.json({
      success: true,
      unreadCount: parseInt(result.rows[0].unread_count)
    });

  } catch (error) {
    console.error('Error getting unread count:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get unread count: ' + error.message
    });
  }
});

// ============ GET MESSAGES FOR REFERRAL ============
router.get('/referral/:referralId', authenticateToken, async (req, res) => {
  try {
    const { referralId } = req.params;
    
    const messages = await db.query(
      `SELECT m.message_id,
              m.referral_id,
              m.sender_id,
              m.receiver_id,
              m.subject,
              m.content,
              m.is_read,
              m.created_at,
              COALESCE(u_sender.name, 'Unknown') AS sender_name
       FROM messages m
       LEFT JOIN users u_sender ON m.sender_id = u_sender.user_id
       WHERE m.referral_id = $1
       ORDER BY m.created_at ASC`,
      [referralId]
    );

    res.json({
      success: true,
      messages: messages.rows
    });

  } catch (error) {
    console.error('Error getting referral messages:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get messages: ' + error.message
    });
  }
});

// ============ SEND MESSAGE ============
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { recipient_id, subject, content, referral_id } = req.body;
    const senderId = req.user.user_id;

    console.log('📨 Sending message:', { recipient_id, subject, content, referral_id });

    // Validate input
    if (!recipient_id || !content) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: recipient_id and content'
      });
    }

    // Verify receiver exists
    const receiverResult = await db.query(
      'SELECT user_id FROM users WHERE user_id = $1',
      [recipient_id]
    );

    if (receiverResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Receiver not found'
      });
    }

    // ✅ INSERT MESSAGE
    const result = await db.query(
      `INSERT INTO messages (referral_id, sender_id, receiver_id, subject, content)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING message_id, created_at`,
      [referral_id || null, senderId, recipient_id, subject || null, content]
    );

    res.json({
      success: true,
      message: 'Message sent',
      messageId: result.rows[0].message_id
    });

  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message: ' + error.message
    });
  }
});

// ============ MARK MESSAGE AS READ ============
router.put('/:messageId/read', authenticateToken, async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.user_id;

    const result = await db.query(
      `UPDATE messages 
       SET is_read = true, read_at = NOW()
       WHERE message_id = $1 AND receiver_id = $2
       RETURNING message_id`,
      [messageId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    res.json({
      success: true,
      message: 'Message marked as read'
    });

  } catch (error) {
    console.error('Error marking message as read:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update message: ' + error.message
    });
  }
});

// ============ DELETE MESSAGE ============
router.delete('/:messageId', authenticateToken, async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.user_id;

    const result = await db.query(
      `DELETE FROM messages 
       WHERE message_id = $1 AND (sender_id = $2 OR receiver_id = $2)
       RETURNING message_id`,
      [messageId, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Message not found or unauthorized'
      });
    }

    res.json({
      success: true,
      message: 'Message deleted'
    });

  } catch (error) {
    console.error('Error deleting message:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete message: ' + error.message
    });
  }
});

// ============ REPLY TO MESSAGE ============
router.post('/:messageId/reply', authenticateToken, async (req, res) => {
  try {
    const { messageId } = req.params;
    const { content } = req.body;
    const senderId = req.user.user_id;

    if (!content || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Reply content cannot be empty'
      });
    }

    // Get original message to reply to
    const originalMessage = await db.query(
      'SELECT message_id, sender_id, receiver_id, referral_id, subject FROM messages WHERE message_id = $1',
      [messageId]
    );

    if (originalMessage.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Original message not found'
      });
    }

    const original = originalMessage.rows[0];
    
    // Determine recipient: reply to the sender of the original message
    const recipient = original.sender_id === senderId ? original.receiver_id : original.sender_id;

    // Create reply message
    const result = await db.query(
      `INSERT INTO messages (sender_id, receiver_id, subject, content, referral_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING message_id, created_at`,
      [senderId, recipient, `RE: ${original.subject || 'Message'}`, content, original.referral_id || null]
    );

    res.json({
      success: true,
      message: 'Reply sent',
      messageId: result.rows[0].message_id
    });

  } catch (error) {
    console.error('Error replying to message:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send reply: ' + error.message
    });
  }
});

module.exports = router;