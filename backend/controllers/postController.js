const { Post, Comment } = require('../models/dbAdapter');
const fs = require('fs');
const path = require('path');

// Helper to determine media type from mimetype or filename
const getMediaType = (file) => {
  if (!file) return 'none';
  if (file.mimetype) {
    if (file.mimetype.startsWith('video/')) return 'video';
    if (file.mimetype.startsWith('image/')) return 'image';
  }
  const ext = path.extname(file.originalname || file).toLowerCase();
  const videoExts = ['.mp4', '.webm', '.ogg', '.mov', '.mkv'];
  return videoExts.includes(ext) ? 'video' : 'image';
};

// Helper to check if user liked a post and normalize media
const formatPost = (post, currentUserId) => {
  const postObj = post.toObject ? post.toObject({ virtuals: true }) : post;
  postObj.isLiked = currentUserId
    ? post.likes && post.likes.some((likeId) => likeId.toString() === currentUserId.toString())
    : false;

  // Ensure media and mediaType are populated
  if (!postObj.media && postObj.image) {
    postObj.media = postObj.image;
    const isVid = ['.mp4', '.webm', '.ogg', '.mov', '.mkv'].some((ext) =>
      postObj.image.toLowerCase().endsWith(ext)
    );
    postObj.mediaType = isVid ? 'video' : 'image';
  }
  return postObj;
};

// @desc    Create a new post
// @route   POST /api/posts
// @access  Private
const createPost = async (req, res, next) => {
  try {
    const { content } = req.body;

    if (!content && !req.file) {
      return res.status(400).json({
        success: false,
        message: 'Post must contain text content, an image, or a video'
      });
    }

    let media = '';
    let mediaType = 'none';

    if (req.file) {
      media = `/uploads/${req.file.filename}`;
      mediaType = getMediaType(req.file);
    }

    const post = await Post.create({
      author: req.user._id,
      content: content || '',
      media,
      mediaType,
      image: media // backward compatibility
    });

    const populatedPost = await Post.findById(post._id).populate(
      'author',
      'name username profileImage'
    );

    res.status(201).json({
      success: true,
      message: 'Post created successfully',
      post: formatPost(populatedPost, req.user._id)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get feed posts (All or Following only)
// @route   GET /api/posts
// @access  Public (Enhanced if authenticated)
const getPosts = async (req, res, next) => {
  try {
    const { type = 'all', page = 1, limit = 15, tag } = req.query;
    let query = {};

    // Filter by following if requested and user is authenticated
    if (type === 'following') {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'You must be logged in to view following feed'
        });
      }
      const followingAuthors = [...req.user.following, req.user._id];
      query.author = { $in: followingAuthors };
    }

    if (tag) {
      query.content = { $regex: `#${tag}`, $options: 'i' };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const posts = await Post.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('author', 'name username profileImage');

    const total = await Post.countDocuments(query);
    const currentUserId = req.user ? req.user._id : null;

    const formattedPosts = posts.map((post) => formatPost(post, currentUserId));

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
      posts: formattedPosts
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single post by ID
// @route   GET /api/posts/:id
// @access  Public (Enhanced if authenticated)
const getPostById = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id)
      .populate('author', 'name username profileImage')
      .populate('likes', 'name username profileImage');

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    const currentUserId = req.user ? req.user._id : null;

    res.status(200).json({
      success: true,
      post: formatPost(post, currentUserId)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a post
// @route   PUT /api/posts/:id
// @access  Private
const updatePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Check if current user is the post author
    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to edit this post'
      });
    }

    const { content } = req.body;
    if (content !== undefined) {
      post.content = content;
    }

    if (req.file) {
      const mediaPath = `/uploads/${req.file.filename}`;
      post.media = mediaPath;
      post.image = mediaPath;
      post.mediaType = getMediaType(req.file);
    }

    const updatedPost = await post.save();
    const populated = await Post.findById(updatedPost._id).populate(
      'author',
      'name username profileImage'
    );

    res.status(200).json({
      success: true,
      message: 'Post updated successfully',
      post: formatPost(populated, req.user._id)
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a post
// @route   DELETE /api/posts/:id
// @access  Private
const deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Author check
    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this post'
      });
    }

    // Delete media file from server if it exists
    const fileToDelete = post.media || post.image;
    if (fileToDelete && fileToDelete.startsWith('/uploads/')) {
      const filePath = path.join(__dirname, '..', fileToDelete);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
        } catch (e) {
          console.error('Error deleting media file:', e);
        }
      }
    }

    // Delete all comments associated with this post
    await Comment.deleteMany({ post: post._id });

    // Delete post
    await Post.findByIdAndDelete(post._id);

    res.status(200).json({
      success: true,
      message: 'Post and associated comments deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Like / Unlike a post
// @route   POST /api/posts/:id/like
// @access  Private
const toggleLikePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    const currentUserId = req.user._id;
    const isLiked = post.likes.includes(currentUserId);

    if (isLiked) {
      post.likes.pull(currentUserId);
    } else {
      post.likes.push(currentUserId);
    }

    await post.save();

    res.status(200).json({
      success: true,
      isLiked: !isLiked,
      likesCount: post.likes.length,
      message: !isLiked ? 'Post liked' : 'Post unliked'
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get posts by a specific user
// @route   GET /api/posts/user/:userId
// @access  Public (Enhanced if authenticated)
const getUserPosts = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { page = 1, limit = 15 } = req.query;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const posts = await Post.find({ author: userId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('author', 'name username profileImage');

    const total = await Post.countDocuments({ author: userId });
    const currentUserId = req.user ? req.user._id : null;

    const formattedPosts = posts.map((post) => formatPost(post, currentUserId));

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
      posts: formattedPosts
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createPost,
  getPosts,
  getPostById,
  updatePost,
  deletePost,
  toggleLikePost,
  getUserPosts
};
