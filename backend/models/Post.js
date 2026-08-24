const mongoose = require('mongoose');

const PostSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    content: {
      type: String,
      default: '',
      maxlength: [2000, 'Post content cannot exceed 2000 characters'],
      trim: true
    },
    media: {
      type: String,
      default: '' // Path to image or video attachment
    },
    mediaType: {
      type: String,
      enum: ['image', 'video', 'none'],
      default: 'none'
    },
    image: {
      type: String,
      default: '' // Legacy fallback
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    commentsCount: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

// Virtual for likes count
PostSchema.virtual('likesCount').get(function () {
  return this.likes ? this.likes.length : 0;
});

// Indexing for faster feed ordering
PostSchema.index({ createdAt: -1 });
PostSchema.index({ author: 1, createdAt: -1 });

module.exports = mongoose.model('Post', PostSchema);
