const { User, Post } = require('../models/dbAdapter');

// @desc    Get user profile by ID or username
// @route   GET /api/users/:idOrUsername
// @access  Public (Enhanced if authenticated)
const getUserProfile = async (req, res, next) => {
  try {
    const { idOrUsername } = req.params;
    let query;

    // Check if parameter is a valid MongoDB ObjectId or username
    if (idOrUsername.match(/^[0-9a-fA-F]{24}$/)) {
      query = { _id: idOrUsername };
    } else {
      query = { username: idOrUsername.toLowerCase() };
    }

    const user = await User.findOne(query)
      .populate('followers', 'name username profileImage bio')
      .populate('following', 'name username profileImage bio');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Count user's posts
    const postsCount = await Post.countDocuments({ author: user._id });

    // Determine if requester is following this user
    let isFollowing = false;
    let isSelf = false;

    if (req.user) {
      isSelf = req.user._id.toString() === user._id.toString();
      isFollowing = user.followers.some(
        (follower) => follower._id.toString() === req.user._id.toString()
      );
    }

    res.status(200).json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        username: user.username,
        email: isSelf ? user.email : undefined,
        profileImage: user.profileImage,
        bio: user.bio,
        followers: user.followers,
        following: user.following,
        followersCount: user.followers.length,
        followingCount: user.following.length,
        postsCount,
        isFollowing,
        isSelf,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update current user profile
// @route   PUT /api/users/profile
// @access  Private
const updateUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const { name, username, bio, removeProfileImage } = req.body;

    // If username is being changed, verify uniqueness
    if (username && username.toLowerCase() !== user.username) {
      const usernameTaken = await User.findOne({
        username: username.toLowerCase(),
        _id: { $ne: user._id }
      });
      if (usernameTaken) {
        return res.status(400).json({
          success: false,
          message: 'Username is already taken by another account'
        });
      }
      user.username = username.toLowerCase().trim();
    }

    if (name) user.name = name.trim();
    if (bio !== undefined) user.bio = bio.trim();

    // Check if new avatar was uploaded
    if (req.file) {
      user.profileImage = `/uploads/${req.file.filename}`;
    } else if (removeProfileImage === 'true') {
      user.profileImage = '';
    }

    const updatedUser = await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: {
        _id: updatedUser._id,
        name: updatedUser.name,
        username: updatedUser.username,
        email: updatedUser.email,
        profileImage: updatedUser.profileImage,
        bio: updatedUser.bio,
        followersCount: updatedUser.followers.length,
        followingCount: updatedUser.following.length,
        createdAt: updatedUser.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Follow / Unfollow a user
// @route   POST /api/users/:id/follow
// @access  Private
const toggleFollowUser = async (req, res, next) => {
  try {
    const targetUserId = req.params.id;
    const currentUserId = req.user._id;

    if (targetUserId.toString() === currentUserId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot follow yourself'
      });
    }

    const targetUser = await User.findById(targetUserId);
    const currentUser = await User.findById(currentUserId);

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: 'Target user not found'
      });
    }

    const isAlreadyFollowing = currentUser.following.includes(targetUserId);

    if (isAlreadyFollowing) {
      // Unfollow
      currentUser.following.pull(targetUserId);
      targetUser.followers.pull(currentUserId);

      await Promise.all([currentUser.save(), targetUser.save()]);

      return res.status(200).json({
        success: true,
        isFollowing: false,
        message: `Unfollowed @${targetUser.username}`,
        followersCount: targetUser.followers.length
      });
    } else {
      // Follow
      currentUser.following.push(targetUserId);
      targetUser.followers.push(currentUserId);

      await Promise.all([currentUser.save(), targetUser.save()]);

      return res.status(200).json({
        success: true,
        isFollowing: true,
        message: `Now following @${targetUser.username}`,
        followersCount: targetUser.followers.length
      });
    }
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users with search/pagination
// @route   GET /api/users
// @access  Public
const getAllUsers = async (req, res, next) => {
  try {
    const { search, limit = 20, page = 1 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
        { bio: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await User.countDocuments(query);

    res.status(200).json({
      success: true,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / parseInt(limit)),
      users
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get suggested users to follow
// @route   GET /api/users/suggested
// @access  Private / Public
const getSuggestedUsers = async (req, res, next) => {
  try {
    let filter = {};

    if (req.user) {
      // Exclude self and users already followed
      filter = {
        _id: { $ne: req.user._id, $nin: req.user.following }
      };
    }

    const suggested = await User.find(filter)
      .select('name username profileImage bio followers')
      .limit(6)
      .sort({ followers: -1, createdAt: -1 });

    res.status(200).json({
      success: true,
      users: suggested
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user followers
// @route   GET /api/users/:id/followers
// @access  Public
const getUserFollowers = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('followers', 'name username profileImage bio followers');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      followers: user.followers
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user following
// @route   GET /api/users/:id/following
// @access  Public
const getUserFollowing = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .populate('following', 'name username profileImage bio followers');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    res.status(200).json({
      success: true,
      following: user.following
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getUserProfile,
  updateUserProfile,
  toggleFollowUser,
  getAllUsers,
  getSuggestedUsers,
  getUserFollowers,
  getUserFollowing
};
