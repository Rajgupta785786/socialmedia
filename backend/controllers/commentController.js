const { Comment, Post } = require('../models/dbAdapter');

// @desc    Get comments for a post
// @route   GET /api/posts/:id/comments
// @access  Public
const getComments = async (req, res, next) => {
  try {
    const { id } = req.params;

    const comments = await Comment.find({ post: id })
      .sort({ createdAt: -1 })
      .populate('author', 'name username profileImage');

    res.status(200).json({
      success: true,
      count: comments.length,
      comments
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a comment to a post
// @route   POST /api/posts/:id/comments
// @access  Private
const createComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { content } = req.body;

    if (!content || content.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Comment text cannot be empty'
      });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    const comment = await Comment.create({
      post: id,
      author: req.user._id,
      content: content.trim()
    });

    // Increment post's comment count
    post.commentsCount = (post.commentsCount || 0) + 1;
    await post.save();

    const populatedComment = await Comment.findById(comment._id).populate(
      'author',
      'name username profileImage'
    );

    res.status(201).json({
      success: true,
      message: 'Comment added',
      comment: populatedComment,
      commentsCount: post.commentsCount
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a comment
// @route   DELETE /api/comments/:id
// @access  Private
const deleteComment = async (req, res, next) => {
  try {
    const comment = await Comment.findById(req.params.id);

    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Check author
    if (comment.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this comment'
      });
    }

    const postId = comment.post;

    // Delete comment
    await Comment.findByIdAndDelete(comment._id);

    // Decrement post comments count
    const post = await Post.findById(postId);
    if (post) {
      post.commentsCount = Math.max(0, (post.commentsCount || 1) - 1);
      await post.save();
    }

    res.status(200).json({
      success: true,
      message: 'Comment deleted successfully',
      commentsCount: post ? post.commentsCount : 0
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getComments,
  createComment,
  deleteComment
};
