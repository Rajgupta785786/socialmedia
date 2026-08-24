/**
 * Nexus Social Media - Explore & Search Logic
 */

const Explore = {
  searchDebounceTimer: null,
  activeTag: null,

  async init() {
    await Auth.initNavbarUser();
    
    // Check if tag query param exists
    const urlParams = new URLSearchParams(window.location.search);
    const tag = urlParams.get('tag');
    const searchQuery = urlParams.get('q');

    if (tag) {
      this.activeTag = tag;
      document.getElementById('explore-search-input').value = `#${tag}`;
      await this.loadPostsByTag(tag);
    } else if (searchQuery) {
      document.getElementById('explore-search-input').value = searchQuery;
      await this.handleSearch(searchQuery);
    } else {
      await this.loadDiscoverFeed();
    }

    this.setupListeners();
  },

  setupListeners() {
    const searchInput = document.getElementById('explore-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        clearTimeout(this.searchDebounceTimer);
        this.searchDebounceTimer = setTimeout(() => {
          if (query.startsWith('#')) {
            this.loadPostsByTag(query.substring(1));
          } else {
            this.handleSearch(query);
          }
        }, 300);
      });
    }
  },

  async handleSearch(query) {
    const resultsContainer = document.getElementById('explore-results-container');

    if (!query) {
      await this.loadDiscoverFeed();
      return;
    }

    resultsContainer.innerHTML = `
      <div class="skeleton" style="height: 70px; margin-bottom: 12px; border-radius: var(--radius-lg);"></div>
      <div class="skeleton" style="height: 70px; margin-bottom: 12px; border-radius: var(--radius-lg);"></div>
    `;

    try {
      // Search users
      const usersData = await API.users.getAll({ search: query, limit: 10 });
      resultsContainer.innerHTML = '';

      if (usersData.users && usersData.users.length > 0) {
        resultsContainer.insertAdjacentHTML(
          'beforeend',
          `<h3 style="font-size: 16px; margin: 16px 0 12px; color: var(--text-secondary);">Matching Creators (${usersData.users.length})</h3>`
        );

        usersData.users.forEach((user) => {
          resultsContainer.insertAdjacentHTML(
            'beforeend',
            `
            <div class="widget-card" style="margin-bottom: 12px; padding: 14px 18px;">
              <div class="suggested-user-card">
                <a href="profile.html?id=${user._id}" class="suggested-user-info">
                  ${UI.renderAvatar(user, 'avatar-md')}
                  <div class="suggested-user-text">
                    <span class="suggested-user-name">${UI.escapeHTML(user.name)}</span>
                    <span class="suggested-user-handle">@${UI.escapeHTML(user.username)}</span>
                    ${user.bio ? `<span style="font-size: 13px; color: var(--text-secondary); margin-top: 4px;">${UI.escapeHTML(user.bio.substring(0, 80))}</span>` : ''}
                  </div>
                </a>
                <a href="profile.html?id=${user._id}" class="btn btn-outline btn-sm">View Profile</a>
              </div>
            </div>
          `
          );
        });
      }

      // Search posts containing term
      const postsData = await API.posts.getAll({ tag: query });
      if (postsData.posts && postsData.posts.length > 0) {
        resultsContainer.insertAdjacentHTML(
          'beforeend',
          `<h3 style="font-size: 16px; margin: 24px 0 12px; color: var(--text-secondary);">Matching Posts (${postsData.posts.length})</h3>`
        );

        const currentUser = API.getCurrentUser();
        postsData.posts.forEach((post) => {
          resultsContainer.insertAdjacentHTML('beforeend', UI.renderPostCard(post, currentUser));
        });
      }

      if (
        (!usersData.users || usersData.users.length === 0) &&
        (!postsData.posts || postsData.posts.length === 0)
      ) {
        resultsContainer.innerHTML = `
          <div class="empty-state">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <h3>No results found</h3>
            <p>We couldn't find any users or posts matching "${UI.escapeHTML(query)}". Try another search!</p>
          </div>
        `;
      }
    } catch (error) {
      resultsContainer.innerHTML = `<p style="color: var(--danger); text-align: center;">Search failed: ${UI.escapeHTML(error.message)}</p>`;
    }
  },

  async loadPostsByTag(tag) {
    const resultsContainer = document.getElementById('explore-results-container');
    resultsContainer.innerHTML = `
      <div style="margin-bottom: 20px;">
        <span style="font-size: 13px; color: var(--text-muted);">Showing posts tagged with</span>
        <h2 style="font-size: 22px; font-weight: 800; color: var(--accent-primary);">#${UI.escapeHTML(tag)}</h2>
      </div>
      <div class="skeleton" style="height: 150px; margin-bottom: 16px; border-radius: var(--radius-xl);"></div>
    `;

    try {
      const data = await API.posts.getAll({ tag });
      resultsContainer.innerHTML = `
        <div style="margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center;">
          <div>
            <span style="font-size: 13px; color: var(--text-muted);">Showing posts tagged with</span>
            <h2 style="font-size: 22px; font-weight: 800; color: var(--accent-primary);">#${UI.escapeHTML(tag)}</h2>
          </div>
          <button class="btn btn-secondary btn-sm" onclick="Explore.loadDiscoverFeed()">Clear Filter</button>
        </div>
      `;

      if (!data.posts || data.posts.length === 0) {
        resultsContainer.insertAdjacentHTML(
          'beforeend',
          `
          <div class="empty-state">
            <h3>No posts with #${UI.escapeHTML(tag)}</h3>
            <p>Be the first creator to post with this hashtag!</p>
          </div>
        `
        );
        return;
      }

      const currentUser = API.getCurrentUser();
      data.posts.forEach((post) => {
        resultsContainer.insertAdjacentHTML('beforeend', UI.renderPostCard(post, currentUser));
      });
    } catch (error) {
      resultsContainer.innerHTML = `<p style="color: var(--danger); text-align: center;">Failed to load tagged posts</p>`;
    }
  },

  async loadDiscoverFeed() {
    const resultsContainer = document.getElementById('explore-results-container');
    resultsContainer.innerHTML = `
      <div class="skeleton" style="height: 140px; margin-bottom: 20px; border-radius: var(--radius-xl);"></div>
      <div class="skeleton" style="height: 180px; margin-bottom: 20px; border-radius: var(--radius-xl);"></div>
    `;

    try {
      const data = await API.posts.getAll({ limit: 15 });
      resultsContainer.innerHTML = `
        <div style="margin-bottom: 18px;">
          <h2 style="font-size: 18px; font-weight: 700; color: var(--text-primary);">Discover Trending Conversations</h2>
        </div>
      `;

      if (!data.posts || data.posts.length === 0) {
        resultsContainer.innerHTML = `
          <div class="empty-state">
            <h3>Feed is quiet</h3>
            <p>Start posting to ignite the conversation!</p>
          </div>
        `;
        return;
      }

      const currentUser = API.getCurrentUser();
      data.posts.forEach((post) => {
        resultsContainer.insertAdjacentHTML('beforeend', UI.renderPostCard(post, currentUser));
      });
    } catch (error) {
      resultsContainer.innerHTML = `<p style="color: var(--danger); text-align: center;">Failed to load discover stream</p>`;
    }
  }
};
