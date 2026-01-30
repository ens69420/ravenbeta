const API_URL = '/api';
let currentUser = null;
let userLinks = [];
let selectedPlan = null;
let promoDiscount = 0;
let currentIconType = 'fontawesome';

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    checkAuth();
    setupNavigation();
    setupEventListeners();
});

// Check authentication
async function checkAuth() {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = '/';
        return;
    }

    try {
        const response = await fetch(`${API_URL}/auth/me`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!response.ok) throw new Error('Invalid token');

        const data = await response.json();
        currentUser = data.user;
        updateUI();
        loadLinks();
        loadSocialLinks();
    } catch (error) {
        localStorage.removeItem('token');
        window.location.href = '/';
    }
}

// Update UI with user data
function updateUI() {
    document.getElementById('usernameDisplay').textContent = currentUser.username;
    document.getElementById('displayName').textContent = currentUser.display_name || currentUser.username;
    document.getElementById('userAvatar').src = currentUser.avatar;
    document.getElementById('uidDisplay').textContent = currentUser.uid || 0;

    // Show admin link if admin
    if (currentUser.is_admin) {
        document.getElementById('adminLink').style.display = 'flex';
    }

    // Settings form
    document.getElementById('settingsAvatar').src = currentUser.avatar;
    document.getElementById('settingsUsername').value = currentUser.username;
    document.getElementById('settingsDisplayName').value = currentUser.display_name || '';
    document.getElementById('settingsBio').value = currentUser.bio || '';
    document.getElementById('settingsDiscordId').value = currentUser.discord_id || '';

    // Appearance
    document.getElementById('themeColor').value = currentUser.theme_color || '#8b5cf6';
    document.getElementById('themeColorValue').textContent = currentUser.theme_color || '#8b5cf6';
    document.getElementById('enterEmoji').value = currentUser.enter_emoji || '🦅';
    document.getElementById('enterText').value = currentUser.enter_text || 'Click to Enter';
    document.getElementById('enterFont').value = currentUser.enter_font || 'Inter';
    document.getElementById('showLoading').checked = currentUser.show_loading !== false;
    document.getElementById('showFooter').checked = currentUser.show_footer !== false;
    document.getElementById('customCursor').value = currentUser.custom_cursor || '';

    // Layout selection
    selectLayout(currentUser.layout || 'vertical');

    // Card style selection
    selectCardStyle(currentUser.card_style || 'default');

    // Effect selection
    selectEffect(currentUser.profile_effect || 'none');

    // Cursor effect selection (VIP)
    selectCursor(currentUser.cursor_effect || 'none');

    // Enter style selection
    selectEnterStyle(currentUser.enter_style || 'default');

    // Embeds
    document.getElementById('spotifyPlaylist').value = currentUser.spotify_playlist || '';
    document.getElementById('musicAutoplay').checked = currentUser.music_autoplay !== false;

    // Music preview
    if (currentUser.music_url) {
        document.getElementById('currentMusic').style.display = 'block';
        document.getElementById('audioPreview').src = currentUser.music_url;
    }

    // Spotify preview
    if (currentUser.spotify_playlist) {
        previewSpotify();
    }

    // Premium status
    updatePremiumStatus();

    // Initialize Audio Player
    initAudioPlayer();
}

// Update premium status display
function updatePremiumStatus() {
    const statusDiv = document.getElementById('premiumStatus');
    if (currentUser.is_premium) {
        const expires = currentUser.premium_expires ? new Date(currentUser.premium_expires).toLocaleDateString() : 'Never';
        statusDiv.innerHTML = `
            <div class="premium-active">
                <i class="fas fa-crown"></i>
                <span>Premium Active</span>
                <small>Expires: ${expires}</small>
            </div>
        `;
    } else {
        statusDiv.innerHTML = `
            <div class="premium-inactive">
                <i class="fas fa-lock"></i>
                <span>Upgrade to Premium for full customization</span>
            </div>
        `;
    }
}

// Setup navigation
function setupNavigation() {
    document.querySelectorAll('.nav-item[data-page]').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            const page = item.dataset.page;
            switchPage(page);
        });
    });
}

function switchPage(page) {
    document.querySelectorAll('.nav-item[data-page]').forEach(i => i.classList.remove('active'));
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

    document.querySelector(`[data-page="${page}"]`)?.classList.add('active');
    document.getElementById(`${page}Page`).classList.add('active');

    const titles = {
        overview: 'Overview',
        links: 'Links',
        appearance: 'Appearance',
        embeds: 'Music & Embeds',
        settings: 'Settings',
        premium: 'Premium'
    };
    document.getElementById('pageTitle').textContent = titles[page] || page;
}

// Event listeners
function setupEventListeners() {
    // Logout
    document.getElementById('logoutBtn').addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.removeItem('token');
        window.location.href = '/';
    });

    // Preview
    document.getElementById('previewBtn').addEventListener('click', (e) => {
        e.preventDefault();
        window.open(`/@${currentUser.username}`, '_blank');
    });

    // Copy link
    document.getElementById('copyLinkBtn').addEventListener('click', () => {
        navigator.clipboard.writeText(`${window.location.origin}/@${currentUser.username}`);
        showToast('Link copied!', 'success');
    });

    // Add link button
    document.getElementById('addLinkBtn').addEventListener('click', openLinkModal);

    // Link form
    document.getElementById('linkForm').addEventListener('submit', handleLinkSubmit);

    // Icon input
    document.getElementById('linkIcon').addEventListener('input', (e) => {
        document.getElementById('iconPreview').className = e.target.value || 'fas fa-link';
    });

    // Icon type selector
    document.querySelectorAll('.icon-type-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.icon-type-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentIconType = btn.dataset.type;

            if (currentIconType === 'fontawesome') {
                document.getElementById('fontawesomeIconGroup').classList.remove('hidden');
                document.getElementById('customIconGroup').classList.add('hidden');
            } else {
                document.getElementById('fontawesomeIconGroup').classList.add('hidden');
                document.getElementById('customIconGroup').classList.remove('hidden');
            }
        });
    });

    // Theme color
    document.getElementById('themeColor').addEventListener('input', (e) => {
        document.getElementById('themeColorValue').textContent = e.target.value;
    });

    // Background type selector
    document.querySelectorAll('.bg-type').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.bg-type').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const type = btn.dataset.type;

            document.getElementById('gradientOptions').classList.toggle('hidden', type !== 'gradient');
            document.getElementById('uploadOptions').classList.toggle('hidden', type === 'gradient');
        });
    });

    // File upload area
    const bgUploadArea = document.getElementById('uploadArea');
    const bgFileInput = document.getElementById('bgFileInput');
    bgUploadArea.addEventListener('click', () => bgFileInput.click());
    bgFileInput.addEventListener('change', handleBgUpload);

    // Music upload
    const musicUploadArea = document.getElementById('musicUploadArea');
    const musicFileInput = document.getElementById('musicFileInput');
    musicUploadArea.addEventListener('click', () => musicFileInput.click());
    musicFileInput.addEventListener('change', handleMusicUpload);

    // Avatar upload
    document.getElementById('changeAvatarBtn').addEventListener('click', () => {
        document.getElementById('avatarInput').click();
    });
    document.getElementById('avatarInput').addEventListener('change', handleAvatarUpload);

    // Profile form
    document.getElementById('profileForm').addEventListener('submit', handleProfileSubmit);

    // Social form
    document.getElementById('socialForm').addEventListener('submit', handleSocialSubmit);

    // Save appearance
    document.getElementById('saveAppearanceBtn').addEventListener('click', saveAppearance);

    // Save embeds
    document.getElementById('saveEmbedsBtn').addEventListener('click', saveEmbeds);

    // Payment form
    document.getElementById('paymentForm').addEventListener('submit', handlePayment);

    // Card number formatting
    document.getElementById('cardNumber').addEventListener('input', (e) => {
        let val = e.target.value.replace(/\D/g, '').substring(0, 16);
        e.target.value = val.replace(/(.{4})/g, '$1 ').trim();
    });

    // Card expiry formatting
    document.getElementById('cardExpiry').addEventListener('input', (e) => {
        let val = e.target.value.replace(/\D/g, '').substring(0, 4);
        if (val.length > 2) val = val.slice(0, 2) + '/' + val.slice(2);
        e.target.value = val;
    });
}

// Layout selection
function selectLayout(layout) {
    document.querySelectorAll('.layout-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.layout === layout);
    });
    currentUser.layout = layout;
}

// Card style selection
function selectCardStyle(style) {
    document.querySelectorAll('.card-style').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.style === style);
    });
    currentUser.card_style = style;
}

// Effect selection
function selectEffect(effect) {
    document.querySelectorAll('.effect-btn[data-effect]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.effect === effect);
    });
    currentUser.profile_effect = effect;
}

// Cursor effect selection (VIP)
function selectCursor(cursor) {
    document.querySelectorAll('.effect-btn[data-cursor]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.cursor === cursor);
    });
    currentUser.cursor_effect = cursor;
}

// Enter style selection
function selectEnterStyle(style) {
    document.querySelectorAll('.effect-btn[data-enterstyle]').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.enterstyle === style);
    });
    currentUser.enter_style = style;
}

// Gradient selection
function selectGradient(gradient) {
    document.querySelectorAll('.gradient-preset').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    currentUser.background_value = gradient;
    currentUser.background_type = 'gradient';
}

// Icon setter
function setIcon(icon) {
    document.getElementById('linkIcon').value = icon;
    document.getElementById('iconPreview').className = icon;
}

// Load user links
async function loadLinks() {
    try {
        const response = await fetch(`${API_URL}/user/links`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await response.json();
        if (data.success) {
            userLinks = data.links;
            renderLinks();
            document.getElementById('totalLinks').textContent = userLinks.filter(l => l.is_active).length;
        }
    } catch (error) {
        console.error('Error loading links:', error);
    }
}

// Load social links
async function loadSocialLinks() {
    try {
        const response = await fetch(`${API_URL}/user/social-links`, {
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });
        const data = await response.json();
        if (data.success && data.links) {
            data.links.forEach(link => {
                const input = document.getElementById(`social${link.platform.charAt(0).toUpperCase() + link.platform.slice(1)}`);
                if (input) input.value = link.url;
            });
        }
    } catch (error) {
        console.error('Error loading social links:', error);
    }
}

// Render links
function renderLinks() {
    const container = document.getElementById('linksContainer');

    if (userLinks.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-link"></i>
                <p>No links yet</p>
                <button class="btn-primary" onclick="openLinkModal()">Add your first link</button>
            </div>
        `;
        return;
    }

    container.innerHTML = userLinks.map(link => `
        <div class="link-card" data-id="${link.id}">
            <div class="link-drag"><i class="fas fa-grip-vertical"></i></div>
            <div class="link-icon">
                ${link.custom_icon_url
            ? `<img src="${link.custom_icon_url}" alt="icon" style="width: 24px; height: 24px; border-radius: 4px;">`
            : `<i class="${link.icon}"></i>`
        }
            </div>
            <div class="link-info">
                <h4>${link.title}</h4>
                <a href="${link.url}" target="_blank">${link.url}</a>
            </div>
            <div class="link-actions">
                <button class="toggle-btn ${link.is_active ? 'active' : ''}" onclick="toggleLink(${link.id})">
                    <i class="fas fa-${link.is_active ? 'eye' : 'eye-slash'}"></i>
                </button>
                <button class="edit-btn" onclick="editLink(${link.id})"><i class="fas fa-edit"></i></button>
                <button class="delete-btn" onclick="deleteLink(${link.id})"><i class="fas fa-trash"></i></button>
            </div>
        </div>
    `).join('');
}

// Link modal functions
function openLinkModal() {
    document.getElementById('linkModalTitle').textContent = 'Add New Link';
    document.getElementById('linkId').value = '';
    document.getElementById('linkTitle').value = '';
    document.getElementById('linkUrl').value = '';
    document.getElementById('linkIcon').value = 'fas fa-link';
    document.getElementById('customIconUrl').value = '';
    document.getElementById('iconPreview').className = 'fas fa-link';
    document.getElementById('linkConfirmation').checked = false;
    document.getElementById('linkModal').classList.add('active');
}

function closeLinkModal() {
    document.getElementById('linkModal').classList.remove('active');
}

function editLink(id) {
    const link = userLinks.find(l => l.id === id);
    if (!link) return;

    document.getElementById('linkModalTitle').textContent = 'Edit Link';
    document.getElementById('linkId').value = link.id;
    document.getElementById('linkTitle').value = link.title;
    document.getElementById('linkUrl').value = link.url;
    document.getElementById('linkIcon').value = link.icon;
    document.getElementById('customIconUrl').value = link.custom_icon_url || '';
    document.getElementById('iconPreview').className = link.icon;
    document.getElementById('linkConfirmation').checked = link.show_confirmation || false;
    document.getElementById('linkModal').classList.add('active');
}

async function handleLinkSubmit(e) {
    e.preventDefault();

    const linkId = document.getElementById('linkId').value;
    const linkData = {
        title: document.getElementById('linkTitle').value,
        url: document.getElementById('linkUrl').value,
        icon: currentIconType === 'fontawesome' ? document.getElementById('linkIcon').value : 'fas fa-link',
        custom_icon_url: currentIconType === 'custom' ? document.getElementById('customIconUrl').value : '',
        show_confirmation: document.getElementById('linkConfirmation').checked
    };

    try {
        const url = linkId ? `${API_URL}/user/links/${linkId}` : `${API_URL}/user/links`;
        const method = linkId ? 'PUT' : 'POST';

        const response = await fetch(url, {
            method,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(linkData)
        });

        const data = await response.json();
        if (data.success) {
            showToast(linkId ? 'Link updated!' : 'Link added!', 'success');
            closeLinkModal();
            loadLinks();
        } else {
            showToast(data.message || 'Error saving link', 'error');
        }
    } catch (error) {
        showToast('Error saving link', 'error');
    }
}

async function toggleLink(id) {
    const link = userLinks.find(l => l.id === id);
    if (!link) return;

    try {
        const response = await fetch(`${API_URL}/user/links/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ is_active: !link.is_active })
        });

        const data = await response.json();
        if (data.success) {
            loadLinks();
        }
    } catch (error) {
        showToast('Error toggling link', 'error');
    }
}

async function deleteLink(id) {
    if (!confirm('Delete this link?')) return;

    try {
        const response = await fetch(`${API_URL}/user/links/${id}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
        });

        const data = await response.json();
        if (data.success) {
            showToast('Link deleted', 'success');
            loadLinks();
        }
    } catch (error) {
        showToast('Error deleting link', 'error');
    }
}

// File upload handlers
async function handleBgUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('background', file);

    try {
        const response = await fetch(`${API_URL}/upload/background`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
            body: formData
        });

        const data = await response.json();
        if (data.success) {
            showToast('Background uploaded!', 'success');
            currentUser.background_value = data.url;
            currentUser.background_type = file.type.startsWith('video') ? 'video' : 'image';
        } else {
            showToast(data.message || 'Upload failed', 'error');
        }
    } catch (error) {
        showToast('Upload failed', 'error');
    }
}

async function handleMusicUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('music', file);

    try {
        const response = await fetch(`${API_URL}/upload/music`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
            body: formData
        });

        const data = await response.json();
        if (data.success) {
            showToast('Music uploaded!', 'success');
            currentUser.music_url = data.url;
            document.getElementById('currentMusic').style.display = 'block';
            document.getElementById('audioPreview').src = data.url;
        } else {
            showToast(data.message || 'Upload failed', 'error');
        }
    } catch (error) {
        showToast('Upload failed', 'error');
    }
}

async function handleAvatarUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('avatar', file);

    try {
        const response = await fetch(`${API_URL}/upload/avatar`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` },
            body: formData
        });

        const data = await response.json();
        if (data.success) {
            showToast('Avatar uploaded!', 'success');
            document.getElementById('settingsAvatar').src = data.url;
            document.getElementById('userAvatar').src = data.url;
            currentUser.avatar = data.url;
        } else {
            showToast(data.message || 'Upload failed', 'error');
        }
    } catch (error) {
        showToast('Upload failed', 'error');
    }
}

async function removeMusic() {
    try {
        await fetch(`${API_URL}/user/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ music_url: '' })
        });
        currentUser.music_url = '';
        document.getElementById('currentMusic').style.display = 'none';
        showToast('Music removed', 'success');
    } catch (error) {
        showToast('Error removing music', 'error');
    }
}

// Spotify preview
function previewSpotify() {
    const url = document.getElementById('spotifyPlaylist').value;
    if (!url) return;

    // Convert Spotify URL to embed URL
    let embedUrl = '';
    const match = url.match(/spotify\.com\/(playlist|album|track)\/([a-zA-Z0-9]+)/);
    if (match) {
        embedUrl = `https://open.spotify.com/embed/${match[1]}/${match[2]}?theme=0`;
    }

    if (embedUrl) {
        document.getElementById('spotifyIframe').src = embedUrl;
        document.getElementById('spotifyPreview').style.display = 'block';
    } else {
        showToast('Invalid Spotify URL', 'error');
    }
}

// Save appearance settings
async function saveAppearance() {
    const updates = {
        theme_color: document.getElementById('themeColor').value,
        enter_emoji: document.getElementById('enterEmoji').value,
        enter_text: document.getElementById('enterText').value,
        enter_font: document.getElementById('enterFont').value,
        enter_style: currentUser.enter_style || 'default',
        card_style: currentUser.card_style,
        layout: currentUser.layout,
        profile_effect: currentUser.profile_effect,
        cursor_effect: currentUser.cursor_effect || 'none',
        show_loading: document.getElementById('showLoading').checked,
        show_footer: document.getElementById('showFooter').checked,
        custom_cursor: document.getElementById('customCursor').value,
        background_type: currentUser.background_type,
        background_value: currentUser.background_value
    };

    try {
        const response = await fetch(`${API_URL}/user/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(updates)
        });

        const data = await response.json();
        if (data.success) {
            showToast('Appearance saved!', 'success');
            Object.assign(currentUser, updates);
        } else {
            showToast(data.message || 'Error saving', 'error');
        }
    } catch (error) {
        showToast('Error saving appearance', 'error');
    }
}

// Save embed settings
async function saveEmbeds() {
    const updates = {
        spotify_playlist: document.getElementById('spotifyPlaylist').value,
        music_autoplay: document.getElementById('musicAutoplay').checked,
        music_url: currentUser.music_url
    };

    try {
        const response = await fetch(`${API_URL}/user/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(updates)
        });

        const data = await response.json();
        if (data.success) {
            showToast('Embed settings saved!', 'success');
            Object.assign(currentUser, updates);
        } else {
            showToast(data.message || 'Error saving', 'error');
        }
    } catch (error) {
        showToast('Error saving embed settings', 'error');
    }
}

// Profile form submit
async function handleProfileSubmit(e) {
    e.preventDefault();

    const updates = {
        display_name: document.getElementById('settingsDisplayName').value,
        bio: document.getElementById('settingsBio').value,
        discord_id: document.getElementById('settingsDiscordId').value
    };

    try {
        const response = await fetch(`${API_URL}/user/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify(updates)
        });

        const data = await response.json();
        if (data.success) {
            showToast('Profile saved!', 'success');
            Object.assign(currentUser, updates);
            document.getElementById('displayName').textContent = updates.display_name;
        } else {
            showToast(data.message || 'Error saving', 'error');
        }
    } catch (error) {
        showToast('Error saving profile', 'error');
    }
}

// Social form submit
async function handleSocialSubmit(e) {
    e.preventDefault();

    const platforms = ['discord', 'instagram', 'twitter', 'spotify', 'steam', 'snapchat', 'youtube', 'tiktok', 'twitch', 'github', 'linkedin', 'telegram', 'pinterest', 'reddit', 'kick'];
    const socialLinks = [];

    platforms.forEach(platform => {
        const input = document.getElementById(`social${platform.charAt(0).toUpperCase() + platform.slice(1)}`);
        if (input && input.value) {
            socialLinks.push({ platform, url: input.value });
        }
    });

    try {
        const response = await fetch(`${API_URL}/user/social-links`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ links: socialLinks })
        });

        const data = await response.json();
        if (data.success) {
            showToast('Social links saved!', 'success');
        } else {
            showToast(data.message || 'Error saving', 'error');
        }
    } catch (error) {
        showToast('Error saving social links', 'error');
    }
}

// Premium functions
function selectPlan(plan) {
    selectedPlan = plan;
    const prices = { monthly: 3, yearly: 25 };
    const displays = {
        monthly: 'Monthly - $3/month',
        yearly: 'Yearly - $25/year'
    };

    document.getElementById('selectedPlanDisplay').textContent = displays[plan];
    updateTotalAmount();
    document.getElementById('paymentModal').classList.add('active');
}

function closePaymentModal() {
    document.getElementById('paymentModal').classList.remove('active');
    selectedPlan = null;
    promoDiscount = 0;
    document.getElementById('promoResult').innerHTML = '';
    document.getElementById('promoCode').value = '';
}

async function validatePromo() {
    const code = document.getElementById('promoCode').value.trim();
    if (!code) return;

    try {
        const response = await fetch(`${API_URL}/user/validate-promo`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({ code })
        });

        const data = await response.json();
        const resultDiv = document.getElementById('promoResult');

        if (data.success) {
            promoDiscount = data.discount;
            resultDiv.innerHTML = `<span style="color: #22c55e;">✓ ${data.discount}% discount applied!</span>`;
            updateTotalAmount();
        } else {
            promoDiscount = 0;
            resultDiv.innerHTML = `<span style="color: #ef4444;">✗ ${data.message}</span>`;
            updateTotalAmount();
        }
    } catch (error) {
        showToast('Error validating promo code', 'error');
    }
}

function updateTotalAmount() {
    const prices = { monthly: 3, yearly: 25 };
    let total = prices[selectedPlan] || 0;
    if (promoDiscount > 0) {
        total = total * (1 - promoDiscount / 100);
    }
    document.getElementById('totalAmount').textContent = `$${total.toFixed(2)}`;
}

async function handlePayment(e) {
    e.preventDefault();

    const prices = { monthly: 3, yearly: 25 };
    let amount = prices[selectedPlan];
    let finalAmount = amount * (1 - promoDiscount / 100);

    try {
        const response = await fetch(`${API_URL}/user/subscribe`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token')}`
            },
            body: JSON.stringify({
                plan: selectedPlan,
                amount,
                promo_code: document.getElementById('promoCode').value || null,
                discount: promoDiscount,
                final_amount: finalAmount,
                card_number: document.getElementById('cardNumber').value,
                billing_address: document.getElementById('billingAddress').value
            })
        });

        const data = await response.json();
        if (data.success) {
            showToast('Premium activated! (Demo mode)', 'success');
            closePaymentModal();
            currentUser.is_premium = true;
            updatePremiumStatus();
        } else {
            showToast(data.message || 'Payment failed', 'error');
        }
    } catch (error) {
        showToast('Payment error', 'error');
    }
}

// Toast notification
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Initialize Custom Audio Player
function initAudioPlayer() {
    const audio = document.getElementById('audioPreview');
    const playBtn = document.getElementById('customPlayBtn');
    const progressBar = document.getElementById('progressBar');
    const progressContainer = document.getElementById('progressContainer');
    const timeDisplay = document.getElementById('timeDisplay');
    const volumeSlider = document.getElementById('volumeSlider');
    const audioFileName = document.getElementById('audioFileName');

    if (!audio || !playBtn) return;

    // Set filename if exists
    if (currentUser.music_url) {
        audio.src = currentUser.music_url;
        audioFileName.textContent = currentUser.music_url.split('/').pop().split('?')[0] || 'Uploaded Track';
        document.getElementById('currentMusic').style.display = 'block';
    }

    // Play/Pause
    playBtn.addEventListener('click', () => {
        if (audio.paused) {
            audio.play();
            playBtn.innerHTML = '<i class="fas fa-pause"></i>';
        } else {
            audio.pause();
            playBtn.innerHTML = '<i class="fas fa-play"></i>';
        }
    });

    // Update Progress
    audio.addEventListener('timeupdate', () => {
        const { duration, currentTime } = audio;
        const progressPercent = (currentTime / duration) * 100;
        progressBar.style.width = `${progressPercent}%`;

        // Time Display
        const minutes = Math.floor(currentTime / 60);
        const seconds = Math.floor(currentTime % 60);
        timeDisplay.textContent = `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
    });

    // Click on progress bar
    progressContainer.addEventListener('click', (e) => {
        const width = progressContainer.clientWidth;
        const clickX = e.offsetX;
        const duration = audio.duration;
        audio.currentTime = (clickX / width) * duration;
    });

    // Volume Control
    volumeSlider.addEventListener('input', (e) => {
        audio.volume = e.target.value;
    });

    // Reset on end
    audio.addEventListener('ended', () => {
        playBtn.innerHTML = '<i class="fas fa-play"></i>';
        progressBar.style.width = '0%';
    });
}
