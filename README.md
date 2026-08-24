# Nexus — Full-Stack Social Media Platform

An internship-grade, production-ready Full-Stack Social Media Web Application built with **Node.js**, **Express.js**, **MongoDB (Mongoose)**, and a responsive **Vanilla JavaScript/CSS3** frontend featuring modern glassmorphism, dark/light themes, real-time feed interactions, secure JWT authentication, and image uploads.

---

## 🌟 Features Overview

### 1. User Authentication & Profiles
- **Secure Registration & Login**: Password encryption via `bcryptjs` with salt rounds and stateless `JSON Web Token (JWT)` authentication.
- **Rich Profiles**: User avatar, bio, follower count, following count, post counter, and join date.
- **Profile Customization**: Live modal to update avatar image, full name, username, and bio.
- **Followers & Following Lists**: Interactive modal lists showing user connections.

### 2. Posts & Feeds
- **Post Creation**: Rich text posts with optional multi-format image attachments (PNG, JPG, WEBP, GIF).
- **Feed Dual-Stream**:
  - **For You**: Global discovery feed.
  - **Following**: Filtered feed containing updates only from followed creators and own posts.
- **Post Management**: Post authors can edit post contents or delete posts (including automatic cleanup of associated comments and media files).
- **Interactive Single Post Permalinks**: Dedicated thread page (`/post.html?id=...`).

### 3. Real-Time Interaction System
- **Dynamic Likes**: Instant heart animation and like counter update without page reloads.
- **Threaded Comments**: Expandable comments section with instant submission, author badges, relative timestamps, and deletion for comment owners.
- **Hashtags & Links**: Automatic hashtag parsing (`#tag`) with one-click filtering.

### 4. Discovery & Explore
- **Live Search**: Debounced search for users by name, username, bio, or hashtag.
- **Suggested Creators**: Intelligent recommendations for users you haven't followed yet.
- **Trending Topics**: Hashtag highlights with instant post filtering.

### 5. UI/UX Design System
- **Dark / Light Theme Toggle**: Persistent user preference saved in `localStorage`.
- **Responsive 3-Column Layout**: Left navigation, Center feed, and Right widgets. Collapses smoothly to mobile bottom navigation.
- **Toast Alerts**: Non-blocking toast notifications for successes, warnings, and errors.
- **Skeleton Shimmers & Lightbox**: Polished loading states and media zoom modals.

---

## 🏗️ Architecture & Project Structure

```
social-media-app/
├── backend/
│   ├── config/
│   │   └── db.js                 # MongoDB Mongoose connection
│   ├── controllers/
│   │   ├── authController.js     # Register, Login, GetMe
│   │   ├── userController.js     # User profile, Follow/Unfollow, Search
│   │   ├── postController.js     # Create, Read, Update, Delete, Like posts
│   │   └── commentController.js  # Add, Delete, List comments
│   ├── middleware/
│   │   ├── authMiddleware.js     # JWT verification & route protection
│   │   ├── uploadMiddleware.js   # Multer file storage & MIME validator
│   │   └── errorMiddleware.js    # Global error & 404 handlers
│   ├── models/
│   │   ├── User.js               # User schema with bcrypt hooks & virtuals
│   │   ├── Post.js               # Post schema with author ref & likes
│   │   └── Comment.js            # Comment schema with post & author refs
│   ├── routes/
│   │   ├── authRoutes.js         # /api/auth
│   │   ├── userRoutes.js         # /api/users
│   │   ├── postRoutes.js         # /api/posts
│   │   └── commentRoutes.js      # /api/comments
│   ├── uploads/                  # User avatars and post images storage
│   └── server.js                 # Express application entry point
├── frontend/
│   ├── css/
│   │   ├── main.css              # Typography, CSS variables, 3-column layout
│   │   ├── components.css        # Buttons, cards, modals, comments, toasts
│   │   └── auth.css              # Glassmorphic auth card and upload dropzone
│   ├── js/
│   │   ├── api.js                # Fetch API service layer
│   │   ├── auth.js               # Session management and auth guards
│   │   ├── ui.js                 # Theme toggler, toasts, modals, templates
│   │   ├── feed.js               # Feed timeline, likes, comments, authoring
│   │   ├── profile.js            # User profile, stats, edit modal
│   │   ├── explore.js            # Live search & discover
│   │   └── post.js               # Single post thread
│   ├── index.html                # Main Feed Page
│   ├── login.html                # Sign In Page
│   ├── register.html             # Sign Up Page
│   ├── profile.html              # Profile & Connection Management
│   ├── explore.html              # Search & Discover Creators
│   └── post.html                 # Single Post Permalinks
├── .env.example
├── .env
├── package.json
└── README.md
```

---

## 🗄️ Database Schemas & Relations

### Users Schema (`User.js`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `_id` | ObjectId | Unique User Identifier |
| `name` | String | Full name of the user |
| `username` | String (Unique) | Unique handle (lowercase, alphanumeric + `_`) |
| `email` | String (Unique) | User email address |
| `password` | String (Hashed) | Bcrypt hash (excluded by default) |
| `profileImage`| String | Path to uploaded profile image |
| `bio` | String | User bio / description |
| `followers` | [ObjectId -> User] | List of user IDs following this account |
| `following` | [ObjectId -> User] | List of user IDs this account follows |
| `createdAt` | Date | Account creation timestamp |

### Posts Schema (`Post.js`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `_id` | ObjectId | Unique Post Identifier |
| `author` | ObjectId -> User | Reference to post author |
| `content` | String | Post body text / markdown / hashtags |
| `image` | String | Attached image URL path |
| `likes` | [ObjectId -> User] | Array of users who liked the post |
| `commentsCount` | Number | Total count of comments on post |
| `createdAt` | Date | Post publication timestamp |

### Comments Schema (`Comment.js`)
| Field | Type | Description |
| :--- | :--- | :--- |
| `_id` | ObjectId | Unique Comment Identifier |
| `post` | ObjectId -> Post | Target post reference |
| `author` | ObjectId -> User | Author of comment |
| `content` | String | Comment text content |
| `createdAt` | Date | Comment creation timestamp |

---

## 📡 REST API Reference

### Authentication
- `POST /api/auth/register` — Register a new account (`name`, `username`, `email`, `password`, optional `profileImage`).
- `POST /api/auth/login` — Sign in (`credential`: email or username, `password`).
- `GET /api/auth/me` — Retrieve current authenticated user profile (`Bearer <JWT>`).

### Users & Profiles
- `GET /api/users` — Explore users with pagination and search query (`?search=...&page=1`).
- `GET /api/users/suggested` — List recommended accounts to follow.
- `GET /api/users/:idOrUsername` — Fetch user profile, follower/following counts, and post counter.
- `PUT /api/users/profile` — Update user profile details and avatar image.
- `POST /api/users/:id/follow` — Follow or Unfollow user (Toggle).
- `GET /api/users/:id/followers` — List followers of user.
- `GET /api/users/:id/following` — List accounts followed by user.

### Posts
- `GET /api/posts` — Get feed posts (`?type=all` or `?type=following`, `?tag=...`, `?page=1`).
- `POST /api/posts` — Create a new post (`content`, optional `image` file).
- `GET /api/posts/:id` — Get single post by ID.
- `PUT /api/posts/:id` — Update post content (Author only).
- `DELETE /api/posts/:id` — Delete post and comments (Author only).
- `POST /api/posts/:id/like` — Like or Unlike a post (Toggle).
- `GET /api/posts/user/:userId` — Fetch posts created by a specific user.

### Comments
- `GET /api/posts/:id/comments` — Get all comments for a post.
- `POST /api/posts/:id/comments` — Add a comment to a post.
- `DELETE /api/comments/:id` — Delete own comment.

---

## 🚀 Setup & Installation Instructions

### Prerequisites
1. **Node.js** (v16.x or higher) installed on your system.
2. **MongoDB**: Local MongoDB Community Server running on `mongodb://127.0.0.1:27017` OR a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) connection URI.

---

### Step 1: Install Dependencies
Open your terminal in the project directory:
```bash
npm install
```
*(On Windows PowerShell, use `npm.cmd install` if execution policies apply).*

---

### Step 2: Configure Environment Variables
Create or verify your `.env` file in the root folder:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/social_media_db
JWT_SECRET=super_secret_nexus_social_jwt_key_2026_change_in_production
JWT_EXPIRE=30d
```

> **Using MongoDB Atlas?**
> Replace `MONGO_URI` with your connection string:
> `MONGO_URI=mongodb+srv://<username>:<password>@cluster0.xxxxx.mongodb.net/social_media_db?retryWrites=true&w=majority`

---

### Step 3: Start the Backend & Frontend Server
Run:
```bash
npm start
```
Or for development with live auto-reload:
```bash
npm run dev
```

---

### Step 4: Open in Your Browser
Visit:
```
http://localhost:5000
```
The server serves both the **REST API** at `/api` and the **Frontend application** seamlessly!

---

## 🧪 Testing Guide

1. **User Registration**:
   - Navigate to `http://localhost:5000/register.html`.
   - Fill in your details and click **Create Account**.
2. **Create a Post**:
   - On the Home Feed (`index.html`), type a message (e.g. `Excited to launch Nexus! #internship #coding`).
   - Click **Add Image** to attach a photo and click **Post**.
3. **Like & Comment**:
   - Click the ❤️ heart button on any post to test the animated like toggle.
   - Click the 💬 comment icon, write a response, and press **Post** or **Enter**.
4. **Follow / Unfollow**:
   - Switch to the **Explore** tab (`explore.html`) or click a user card in "Who to follow".
   - Click **Follow** on a creator.
   - Return to Home and switch to the **Following** tab to view only updates from accounts you follow.
5. **Edit Profile**:
   - Go to **Profile** and click **Edit Profile** to change your bio, name, or profile picture.

---

## 🛠️ Common Errors & Solutions

| Error | Root Cause | Solution |
| :--- | :--- | :--- |
| `MongoDB Connection Error: connect ECONNREFUSED 127.0.0.1:27017` | Local MongoDB service is not running | Start MongoDB service (`net start MongoDB` on Windows or `mongod`) or supply a cloud MongoDB Atlas URI in `.env`. |
| `Duplicate value entered for 'username'` | Username is already taken | Choose a unique username. |
| `File is too large. Maximum allowed size is 5MB` | Uploaded image exceeds 5MB limit | Select an image file smaller than 5MB. |
| `Not authorized, invalid or expired token` | JWT session expired or missing | Log in again via `login.html`. |
| `npm.ps1 cannot be loaded` | Windows PowerShell execution policy | Run `npm.cmd <command>` or `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass`. |

---

## 📄 License
This project is open-source and created as an internship full-stack social media platform.
