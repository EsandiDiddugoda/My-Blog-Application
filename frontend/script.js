// script.js for BlogApp
// Handles authentication, blog management, and UI interactivity

// --- Utility Functions ---
function getUser() {
    return JSON.parse(localStorage.getItem('user'));
}

function setUser(user) {
    localStorage.setItem('user', JSON.stringify(user));
    // After registration, also call the backend login endpoint to set the PHP session
    if (window.location.pathname.endsWith('register.html')) {
        apiRequest('../backend/login.php', { username: user.username, password: document.getElementById('password').value })
            .then(res => {
                window.location.replace('editor.html');
            });
    }
}

function logoutUser() {
    logoutUserApi();
}

// --- AJAX Utility ---
function apiRequest(url, data) {
    return fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data)
    }).then(res => res.json());
}

// --- Blog Management ---
function fetchBlogs() {
    return fetch('../backend/get_blogs.php', {
        method: 'POST',
        credentials: 'include'
    }).then(res => res.json());
}

function createOrUpdateBlog(data) {
    return apiRequest('../backend/blog_editor.php', data);
}

function deleteBlogApi(id) {
    return apiRequest('../backend/delete_blog.php', { id });
}

function editBlog(id) {
    window.location.href = `editor.html?id=${id}`;
}

// --- Authentication ---
if (window.location.pathname.endsWith('login.html')) {
    const form = document.querySelector('form');
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            const username = document.getElementById('username').value.trim();
            const password = document.getElementById('password').value.trim();
            apiRequest('../backend/login.php', { username, password })
                .then(res => {
                    if (res.success) {
                        setUser({ username });
                        window.location.href = 'index.html';
                    } else {
                        showError(res.message);
                    }
                });
        });
    }
}

// --- Registration handler ---
if (window.location.pathname.endsWith('register.html')) {
    const form = document.querySelector('form');
    const emailInput = document.getElementById('email');
    if (emailInput) {
        emailInput.addEventListener('input', function() {
            this.value = this.value.toLowerCase();
        });
    }
    if (form) {
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            const username = document.getElementById('username').value;
            let email = document.getElementById('email').value;
            email = email.toLowerCase(); // Force email to lowercase before sending
            document.getElementById('email').value = email; // Update input field visually
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirm-password').value;
            apiRequest('../backend/register.php', { username, email, password, confirmPassword })
                .then(res => {
                    if (res.success) {
                        setUser({ username, email });
                        // Do not redirect here, let setUser handle it
                    } else {
                        showError(res.message);
                    }
                });
        });
    }
}

function showError(msg) {
    let errorDiv = document.getElementById('error-message');
    if (!errorDiv) {
        errorDiv = document.createElement('div');
        errorDiv.id = 'error-message';
        errorDiv.style.color = '#963074';
        errorDiv.style.background = '#ffc5ec';
        errorDiv.style.borderRadius = '10px';
        errorDiv.style.padding = '10px';
        errorDiv.style.margin = '10px 0';
        errorDiv.style.textAlign = 'center';
        const form = document.querySelector('form');
        if (form && form.parentNode) {
            form.parentNode.insertBefore(errorDiv, form);
        }
    }
    errorDiv.textContent = msg;
}

function showErrorWithLogin(msg) {
    // Only show the error if the user is truly not logged in (no Logout button in nav)
    const nav = document.querySelector('nav');
    const hasLogout = nav && Array.from(nav.querySelectorAll('a')).some(a => a.textContent === 'Logout');
    if (hasLogout) {
        // User is logged in, do not show the error
        return;
    }
    let errorDiv = document.getElementById('error-message');
    if (!errorDiv) {
        errorDiv = document.createElement('div');
        errorDiv.id = 'error-message';
        errorDiv.style.color = '#963074';
        errorDiv.style.background = '#ffc5ec';
        errorDiv.style.borderRadius = '10px';
        errorDiv.style.padding = '20px';
        errorDiv.style.margin = '10px 0';
        errorDiv.style.textAlign = 'center';
        const form = document.querySelector('form');
        if (form && form.parentNode) {
            form.parentNode.insertBefore(errorDiv, form);
        }
    }
    errorDiv.innerHTML = `
        <p>${msg}</p>
        <button onclick="window.location.href='login.html'" style="margin-top: 10px; padding: 8px 16px; background-color:rgb(247, 219, 238); color: #963074; border: none; border-radius: 5px; cursor: pointer; font-size:15px;">Login</button>
    `;
}

// --- HOME PAGE ---
if (window.location.pathname.endsWith('index.html')) {
    const blogList = document.getElementById('blog-list');
    if (blogList) {
        fetchBlogs().then(res => {
            blogList.innerHTML = '';
            const blogs = res.blogs || [];
            const userId = res.currentUserId;

            if (blogs.length === 0) {
                blogList.innerHTML = `
                    <div class="blog-card">
                        <h2>Sample Blog Title</h2>
                        <p class="blog-meta">By Author Name on 2025-10-17</p>
                        <p class="blog-excerpt">This is a short excerpt of the blog post...</p>
                        <a href="blog.html">Read More</a>
                    </div>
                `;
            } else {
                blogs.forEach(blog => {
                    const card = document.createElement('div');
                    card.className = 'blog-card';
                    card.innerHTML = `
                        <h2>${blog.title}</h2>
                        <p class="blog-meta">By ${blog.author} on ${blog.created_at}</p>
                        <p class="blog-excerpt">${blog.content.substring(0, 80)}...</p>
                        <a href="blog.html?id=${blog.id}">Read More</a>
                    `;

                    if (userId && userId === blog.user_id) {
                        const actionsDiv = document.createElement('div');
                        actionsDiv.className = 'blog-actions';

                        const editBtn = document.createElement('button');
                        editBtn.textContent = 'Edit';
                        editBtn.addEventListener('click', () => editBlog(blog.id));

                        const deleteBtn = document.createElement('button');
                        deleteBtn.textContent = 'Delete';
                        deleteBtn.addEventListener('click', (event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            if (confirm('Are you sure you want to delete this blog?')) {
                                deleteBlogApi(blog.id).then(res => {
                                    if (res.success) {
                                        window.location.href = 'index.html';
                                    } else {
                                        alert(res.message);
                                    }
                                });
                            }
                        });

                        actionsDiv.appendChild(editBtn);
                        actionsDiv.appendChild(deleteBtn);
                        card.appendChild(actionsDiv);
                    }

                    blogList.appendChild(card);
                });
            }
        });
    }
}

// --- BLOG VIEW PAGE ---
if (window.location.pathname.endsWith('blog.html')) {
    const blogContent = document.getElementById('blog-content');
    if (blogContent) {
        const params = new URLSearchParams(window.location.search);
        const id = params.get('id');
        fetchBlogs().then(res => {
            const blogs = res.blogs || [];
            const userId = res.currentUserId;
            const blog = blogs.find(b => b.id == id);

            if (blog) {
                blogContent.innerHTML = `
                    <h2>${blog.title}</h2>
                    <p class="blog-meta">By ${blog.author} on ${blog.created_at}</p>
                    <div class="blog-body">${blog.content}</div>
                `;

                if (userId && userId === blog.user_id) {
                    const actionsDiv = document.createElement('div');
                    actionsDiv.className = 'blog-actions';

                    const editBtn = document.createElement('button');
                    editBtn.textContent = 'Edit';
                    editBtn.addEventListener('click', () => {
                        window.location.href = `editor.html?id=${blog.id}`;
                    });

                    const deleteBtn = document.createElement('button');
                    deleteBtn.textContent = 'Delete';
                    deleteBtn.addEventListener('click', (event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        if (confirm('Are you sure you want to delete this blog?')) {
                            deleteBlogApi(blog.id).then(res => {
                                if (res.success) {
                                    window.location.href = 'index.html';
                                } else {
                                    alert(res.message);
                                }
                            });
                        }
                    });

                    actionsDiv.appendChild(editBtn);
                    actionsDiv.appendChild(deleteBtn);
                    blogContent.appendChild(actionsDiv);
                }
            } else {
                blogContent.innerHTML = `
                    <div style="color: #d291bc; background: #ffe4ec; border-radius: 16px; padding: 32px 20px; text-align: center; margin: 32px 0; font-size: 1.2rem; max-width: 500px; margin-left: auto; margin-right: auto; box-shadow: 0 2px 12px #e0c3fc55;">
                        <p style="margin-bottom: 18px;">You must be logged in to view or add a blog.</p>
                        <button id="loginBtn" style="background: #bfeaff; color: #1153a3; border: none; border-radius: 16px; padding: 12px 28px; font-size: 1.1rem; font-weight: 700; cursor: pointer; margin-top: 10px;">Login</button>
                    </div>
                `;
            }
        });
    }
}

// --- EDITOR PAGE ---
if (window.location.pathname.endsWith('editor.html')) {
    const form = document.querySelector('form');
    if (form) {
        const params = new URLSearchParams(window.location.search);
        const id = params.get('id');
        if (id) {
            fetchBlogs().then(res => {
                const blogs = res.blogs || [];
                const blog = blogs.find(b => b.id == id);
                if (blog) {
                    document.getElementById('title').value = blog.title;
                    document.getElementById('content').value = blog.content;
                }
            });
        }
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const title = document.getElementById('title').value;
            const content = document.getElementById('content').value;
            const data = { title, content };
            if (id) data.id = id;
            createOrUpdateBlog(data).then(res => {
                if (res.success) {
                    window.location.href = 'index.html';
                } else {
                    showErrorWithLogin(res.message);
                }
            });
        });
    }
}

// --- LOGOUT ---
function logoutUserApi() {
    fetch('../backend/logout.php', {
        method: 'POST',
        credentials: 'include'
    }).then(() => {
        localStorage.removeItem('user');
        window.location.href = 'login.html';
    });
}

// --- SHOW/HIDE NAV BASED ON AUTH ---
document.addEventListener('DOMContentLoaded', () => {
    const user = getUser();
    const nav = document.querySelector('nav');
    if (nav && user) {
        const logoutLink = document.createElement('a');
        logoutLink.href = '#';
        logoutLink.textContent = 'Logout';
        logoutLink.addEventListener('click', (e) => {
            e.preventDefault();
            logoutUser();
        });
        nav.appendChild(logoutLink);

        Array.from(nav.querySelectorAll('a')).forEach(a => {
            if (a.textContent === 'Login' || a.textContent === 'Register') {
                a.style.display = 'none';
            }
        });
    }
});