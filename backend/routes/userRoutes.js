const express = require('express');
const router = express.Router();
const {
  getUserProfile,
  updateUserProfile,
  toggleFollowUser,
  getAllUsers,
  getSuggestedUsers,
  getUserFollowers,
  getUserFollowing
} = require('../controllers/userController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// Get all users / search
router.get('/', optionalAuth, getAllUsers);

// Suggested users to follow
router.get('/suggested', optionalAuth, getSuggestedUsers);

// Update user profile
router.put('/profile', protect, upload.single('profileImage'), updateUserProfile);

// Follow / Unfollow user
router.post('/:id/follow', protect, toggleFollowUser);

// Get followers / following
router.get('/:id/followers', getUserFollowers);
router.get('/:id/following', getUserFollowing);

// Get user profile by id or username
router.get('/:idOrUsername', optionalAuth, getUserProfile);

module.exports = router;
