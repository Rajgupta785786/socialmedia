const express = require('express');
const router = express.Router();
const {
  createPost,
  getPosts,
  getPostById,
  updatePost,
  deletePost,
  toggleLikePost,
  getUserPosts
} = require('../controllers/postController');
const {
  getComments,
  createComment
} = require('../controllers/commentController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');

// Get all posts or create a new post
router
  .route('/')
  .get(optionalAuth, getPosts)
  .post(protect, upload.single('image'), createPost);

// Get user posts
router.get('/user/:userId', optionalAuth, getUserPosts);

// Single post operations
router
  .route('/:id')
  .get(optionalAuth, getPostById)
  .put(protect, upload.single('image'), updatePost)
  .delete(protect, deletePost);

// Like / Unlike post
router.post('/:id/like', protect, toggleLikePost);

// Comments for a specific post
router
  .route('/:id/comments')
  .get(getComments)
  .post(protect, createComment);

module.exports = router;
