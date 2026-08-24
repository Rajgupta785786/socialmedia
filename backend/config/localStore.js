const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const usersFile = path.join(dataDir, 'users.json');
const postsFile = path.join(dataDir, 'posts.json');
const commentsFile = path.join(dataDir, 'comments.json');

// Helper to generate 24-char hex ObjectId string
const generateId = () => {
  const timestamp = Math.floor(Date.now() / 1000).toString(16).padStart(8, '0');
  const random = Array.from({ length: 16 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  return timestamp + random;
};

// Initial Seed Data
const initData = async () => {
  if (!fs.existsSync(usersFile)) {
    const passwordHash = await bcrypt.hash('password123', 10);
    const demoUsers = [
      {
        _id: '650000000000000000000001',
        name: 'Sarah Connor',
        username: 'sarah_dev',
        email: 'sarah@example.com',
        password: passwordHash,
        profileImage: '',
        bio: 'Senior Full-Stack Engineer & Open Source Enthusiast 🚀 Building modern web apps.',
        followers: ['650000000000000000000002'],
        following: ['650000000000000000000002'],
        createdAt: new Date(Date.now() - 86400000 * 5).toISOString()
      },
      {
        _id: '650000000000000000000002',
        name: 'Alex Rivera',
        username: 'alex_r',
        email: 'alex@example.com',
        password: passwordHash,
        profileImage: '',
        bio: 'UI/UX Designer & Creative Technologist. Crafting glassmorphic interfaces ✨',
        followers: ['650000000000000000000001'],
        following: ['650000000000000000000001'],
        createdAt: new Date(Date.now() - 86400000 * 10).toISOString()
      },
      {
        _id: '650000000000000000000003',
        name: 'Tech Insights',
        username: 'techinsights',
        email: 'tech@example.com',
        password: passwordHash,
        profileImage: '',
        bio: 'Daily updates on AI, Web3, FullStack development, and Tech Careers 🌐',
        followers: ['650000000000000000000001', '650000000000000000000002'],
        following: [],
        createdAt: new Date(Date.now() - 86400000 * 20).toISOString()
      }
    ];
    fs.writeFileSync(usersFile, JSON.stringify(demoUsers, null, 2));
  }

  if (!fs.existsSync(postsFile)) {
    const demoPosts = [
      {
        _id: '651000000000000000000001',
        author: '650000000000000000000001',
        content: 'Excited to announce our new internship project platform #Nexus! Built with Node.js, Express, MongoDB, and modern glassmorphism. What do you think? 🚀 #FullStack #WebDevelopment',
        media: '',
        mediaType: 'none',
        image: '',
        likes: ['650000000000000000000002'],
        commentsCount: 1,
        createdAt: new Date(Date.now() - 3600000 * 3).toISOString()
      },
      {
        _id: '651000000000000000000002',
        author: '650000000000000000000002',
        content: 'Design tip of the day: Combine subtle background glows with glassmorphic cards for that sleek premium dark mode aesthetic! ✨ #UIUXDesign #Design #WebDev',
        media: '',
        mediaType: 'none',
        image: '',
        likes: ['650000000000000000000001', '650000000000000000000003'],
        commentsCount: 0,
        createdAt: new Date(Date.now() - 3600000 * 6).toISOString()
      },
      {
        _id: '651000000000000000000003',
        author: '650000000000000000000003',
        content: 'JavaScript remains the most in-demand language for full-stack engineering in 2026. Keep building real projects! #JavaScript #Internship2026 #Coding',
        media: '',
        mediaType: 'none',
        image: '',
        likes: ['650000000000000000000001'],
        commentsCount: 0,
        createdAt: new Date(Date.now() - 3600000 * 12).toISOString()
      }
    ];
    fs.writeFileSync(postsFile, JSON.stringify(demoPosts, null, 2));
  }

  if (!fs.existsSync(commentsFile)) {
    const demoComments = [
      {
        _id: '652000000000000000000001',
        post: '651000000000000000000001',
        author: '650000000000000000000002',
        content: 'Looks super clean and responsive! Great work 🎉',
        createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
      }
    ];
    fs.writeFileSync(commentsFile, JSON.stringify(demoComments, null, 2));
  }
};

initData();

const readJSON = (filePath) => {
  try {
    if (!fs.existsSync(filePath)) return [];
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (e) {
    return [];
  }
};

const writeJSON = (filePath, data) => {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
};

// Wrapper with user methods
const wrapUser = (u) => {
  if (!u) return null;
  const userObj = { ...u };
  userObj.followers = (userObj.followers || []).map((f) => (typeof f === 'string' ? { _id: f } : f));
  userObj.following = (userObj.following || []).map((f) => (typeof f === 'string' ? { _id: f } : f));
  userObj.followersCount = userObj.followers.length;
  userObj.followingCount = userObj.following.length;

  userObj.matchPassword = async function (enteredPassword) {
    return await bcrypt.compare(enteredPassword, this.password);
  };

  userObj.save = async function () {
    const users = readJSON(usersFile);
    const idx = users.findIndex((x) => x._id === this._id);
    const toSave = {
      ...this,
      followers: this.followers.map((f) => (f._id ? f._id : f)),
      following: this.following.map((f) => (f._id ? f._id : f))
    };
    delete toSave.matchPassword;
    delete toSave.save;
    delete toSave.select;
    delete toSave.populate;

    if (idx !== -1) {
      users[idx] = toSave;
    } else {
      users.push(toSave);
    }
    writeJSON(usersFile, users);
    return wrapUser(toSave);
  };

  return userObj;
};

// Wrapper for Post
const wrapPost = (p) => {
  if (!p) return null;
  const postObj = { ...p };
  postObj.likes = (postObj.likes || []).map((l) => (typeof l === 'string' ? l : l._id || l));
  postObj.likesCount = postObj.likes.length;
  postObj.commentsCount = postObj.commentsCount || 0;

  // Add pull and push helpers to likes array
  postObj.likes.pull = function (item) {
    const s = String(item);
    const idx = this.findIndex((x) => String(x) === s);
    if (idx !== -1) this.splice(idx, 1);
  };
  postObj.likes.push = function (item) {
    const s = String(item);
    if (!this.includes(s)) Array.prototype.push.call(this, s);
  };

  postObj.save = async function () {
    const posts = readJSON(postsFile);
    const idx = posts.findIndex((x) => x._id === this._id);
    const toSave = {
      ...this,
      author: this.author && this.author._id ? this.author._id : this.author,
      likes: [...this.likes]
    };
    delete toSave.save;
    delete toSave.toObject;
    delete toSave.populate;

    if (idx !== -1) {
      posts[idx] = toSave;
    } else {
      posts.push(toSave);
    }
    writeJSON(postsFile, posts);
    return wrapPost(toSave);
  };

  postObj.toObject = function (opts) {
    return { ...this };
  };

  return postObj;
};

// Local User Model
const LocalUser = {
  findOne(query) {
    const users = readJSON(usersFile);
    let match = null;

    if (query._id) {
      match = users.find((u) => u._id === String(query._id));
    } else if (query.email) {
      match = users.find((u) => u.email.toLowerCase() === String(query.email).toLowerCase());
    } else if (query.username) {
      match = users.find((u) => u.username.toLowerCase() === String(query.username).toLowerCase());
    } else if (query.$or) {
      match = users.find((u) =>
        query.$or.some((cond) => {
          if (cond.email && u.email.toLowerCase() === cond.email.toLowerCase()) return true;
          if (cond.username && u.username.toLowerCase() === cond.username.toLowerCase()) return true;
          return false;
        })
      );
    }

    const wrapped = wrapUser(match);
    const chain = {
      _user: wrapped,
      select() { return this; },
      populate() {
        if (this._user) {
          const allUsers = readJSON(usersFile);
          this._user.followers = this._user.followers.map((f) => {
            const found = allUsers.find((x) => x._id === (f._id || f));
            return found ? { _id: found._id, name: found.name, username: found.username, profileImage: found.profileImage, bio: found.bio } : f;
          });
          this._user.following = this._user.following.map((f) => {
            const found = allUsers.find((x) => x._id === (f._id || f));
            return found ? { _id: found._id, name: found.name, username: found.username, profileImage: found.profileImage, bio: found.bio } : f;
          });
        }
        return this;
      },
      then(resolve) { resolve(this._user); }
    };
    return chain;
  },

  findById(id) {
    return this.findOne({ _id: id });
  },

  find(query = {}) {
    let users = readJSON(usersFile);

    if (query.$or) {
      users = users.filter((u) =>
        query.$or.some((c) => {
          if (c.name && c.name.$regex && new RegExp(c.name.$regex, 'i').test(u.name)) return true;
          if (c.username && c.username.$regex && new RegExp(c.username.$regex, 'i').test(u.username)) return true;
          if (c.bio && c.bio.$regex && new RegExp(c.bio.$regex, 'i').test(u.bio)) return true;
          return false;
        })
      );
    }

    if (query._id && query._id.$ne) {
      users = users.filter((u) => u._id !== String(query._id.$ne));
    }
    if (query._id && query._id.$nin) {
      const nin = query._id.$nin.map(String);
      users = users.filter((u) => !nin.includes(String(u._id)));
    }

    const chain = {
      _users: users.map(wrapUser),
      select() { return this; },
      sort() { return this; },
      skip(n) { this._users = this._users.slice(n); return this; },
      limit(n) { this._users = this._users.slice(0, n); return this; },
      populate() { return this; },
      then(resolve) { resolve(this._users); }
    };
    return chain;
  },

  async create(data) {
    const users = readJSON(usersFile);
    const passwordHash = await bcrypt.hash(data.password, 10);
    const newUser = {
      _id: generateId(),
      name: data.name,
      username: data.username.toLowerCase(),
      email: data.email.toLowerCase(),
      password: passwordHash,
      profileImage: data.profileImage || '',
      bio: data.bio || '',
      followers: [],
      following: [],
      createdAt: new Date().toISOString()
    };
    users.unshift(newUser);
    writeJSON(usersFile, users);
    return wrapUser(newUser);
  },

  async countDocuments(query = {}) {
    const users = readJSON(usersFile);
    return users.length;
  }
};

// Local Post Model
const LocalPost = {
  find(query = {}) {
    let posts = readJSON(postsFile);
    const users = readJSON(usersFile);

    if (query.author) {
      if (query.author.$in) {
        const allowed = query.author.$in.map(String);
        posts = posts.filter((p) => allowed.includes(String(p.author)));
      } else {
        posts = posts.filter((p) => String(p.author) === String(query.author));
      }
    }

    if (query.content && query.content.$regex) {
      const reg = new RegExp(query.content.$regex, 'i');
      posts = posts.filter((p) => reg.test(p.content));
    }

    const populated = posts.map((p) => {
      const authorUser = users.find((u) => u._id === String(p.author)) || {
        _id: p.author,
        name: 'Nexus Creator',
        username: 'creator',
        profileImage: ''
      };
      const wrapped = wrapPost(p);
      wrapped.author = {
        _id: authorUser._id,
        name: authorUser.name,
        username: authorUser.username,
        profileImage: authorUser.profileImage
      };
      return wrapped;
    });

    const chain = {
      _posts: populated,
      sort() { return this; },
      skip(n) { this._posts = this._posts.slice(n); return this; },
      limit(n) { this._posts = this._posts.slice(0, n); return this; },
      populate() { return this; },
      then(resolve) { resolve(this._posts); }
    };
    return chain;
  },

  findById(id) {
    const posts = readJSON(postsFile);
    const users = readJSON(usersFile);
    const match = posts.find((p) => p._id === String(id));

    let wrapped = null;
    if (match) {
      const authorUser = users.find((u) => u._id === String(match.author)) || {
        _id: match.author,
        name: 'Nexus Creator',
        username: 'creator',
        profileImage: ''
      };
      wrapped = wrapPost(match);
      wrapped.author = {
        _id: authorUser._id,
        name: authorUser.name,
        username: authorUser.username,
        profileImage: authorUser.profileImage
      };
    }

    const chain = {
      _post: wrapped,
      populate() { return this; },
      then(resolve) { resolve(this._post); }
    };
    return chain;
  },

  async create(data) {
    const posts = readJSON(postsFile);
    const newPost = {
      _id: generateId(),
      author: String(data.author),
      content: data.content || '',
      media: data.media || data.image || '',
      mediaType: data.mediaType || 'none',
      image: data.image || data.media || '',
      likes: [],
      commentsCount: 0,
      createdAt: new Date().toISOString()
    };
    posts.unshift(newPost);
    writeJSON(postsFile, posts);
    return wrapPost(newPost);
  },

  async findByIdAndDelete(id) {
    let posts = readJSON(postsFile);
    posts = posts.filter((p) => p._id !== String(id));
    writeJSON(postsFile, posts);
    return true;
  },

  async countDocuments(query = {}) {
    let posts = readJSON(postsFile);
    if (query.author) {
      posts = posts.filter((p) => String(p.author) === String(query.author));
    }
    return posts.length;
  }
};

// Local Comment Model
const LocalComment = {
  find(query = {}) {
    const comments = readJSON(commentsFile);
    const users = readJSON(usersFile);
    const filtered = comments.filter((c) => String(c.post) === String(query.post));

    const populated = filtered.map((c) => {
      const author = users.find((u) => u._id === String(c.author)) || {
        _id: c.author,
        name: 'User',
        username: 'user',
        profileImage: ''
      };
      return {
        ...c,
        author: {
          _id: author._id,
          name: author.name,
          username: author.username,
          profileImage: author.profileImage
        }
      };
    });

    const chain = {
      _comments: populated,
      sort() { return this; },
      populate() { return this; },
      then(resolve) { resolve(this._comments); }
    };
    return chain;
  },

  findById(id) {
    const comments = readJSON(commentsFile);
    const match = comments.find((c) => c._id === String(id));
    const chain = {
      _comment: match ? { ...match } : null,
      then(resolve) { resolve(this._comment); }
    };
    return chain;
  },

  async create(data) {
    const comments = readJSON(commentsFile);
    const newComment = {
      _id: generateId(),
      post: String(data.post),
      author: String(data.author),
      content: data.content,
      createdAt: new Date().toISOString()
    };
    comments.push(newComment);
    writeJSON(commentsFile, comments);
    return newComment;
  },

  async findByIdAndDelete(id) {
    let comments = readJSON(commentsFile);
    comments = comments.filter((c) => c._id !== String(id));
    writeJSON(commentsFile, comments);
    return true;
  },

  async deleteMany(query = {}) {
    let comments = readJSON(commentsFile);
    if (query.post) {
      comments = comments.filter((c) => String(c.post) !== String(query.post));
      writeJSON(commentsFile, comments);
    }
    return true;
  }
};

module.exports = {
  LocalUser,
  LocalPost,
  LocalComment,
  generateId
};
