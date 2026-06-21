// --- Application State ---
const state = {
  books: [],
  currentSection: 'home',
  selectedBookId: null
};

// --- Gradient Palette for Book Covers ---
const COVER_GRADIENTS = [
  'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)', // Indigo to Purple
  'linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)', // Pink to Rose
  'linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%)', // Sky to Royal Blue
  'linear-gradient(135deg, #10b981 0%, #059669 100%)', // Emerald to Green
  'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)', // Amber to Orange
  'linear-gradient(135deg, #84cc16 0%, #22c55e 100%)', // Lime to Green
  'linear-gradient(135deg, #f43f5e 0%, #d946ef 100%)', // Rose to Fuchsia
  'linear-gradient(135deg, #06b6d4 0%, #0891b2 100%)'  // Cyan to Dark Cyan
];

// Hash function to choose a gradient deterministically based on book title
function getDeterministicGradient(title) {
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = title.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % COVER_GRADIENTS.length;
  return COVER_GRADIENTS[index];
}

// --- LocalStorage Helpers ---
function loadBooksFromStorage() {
  const stored = localStorage.getItem('bookmate_books');
  state.books = stored ? JSON.parse(stored) : [];
}

function saveBooksToStorage() {
  localStorage.setItem('bookmate_books', JSON.stringify(state.books));
}

// --- DOM elements ---
const dom = {
  navLinks: document.querySelectorAll('.nav-item a'),
  sections: document.querySelectorAll('.app-section'),
  mobileMenuToggle: document.querySelector('.menu-toggle'),
  navMenu: document.querySelector('.nav-menu'),
  
  // Home elements
  btnStart: document.getElementById('btn-start'),
  
  // Registration form
  registerForm: document.getElementById('register-form'),
  
  // Library elements
  bookGrid: document.getElementById('book-grid'),
  searchInput: document.getElementById('search-input'),
  sortSelect: document.getElementById('sort-select'),
  
  // Modal elements
  modalOverlay: document.getElementById('modal-overlay'),
  modalCloseBtn: document.getElementById('modal-close-btn'),
  modalHeader: document.getElementById('modal-header'),
  modalTitle: document.getElementById('modal-title'),
  modalAuthor: document.getElementById('modal-author'),
  modalGenreTag: document.getElementById('modal-genre-tag'),
  modalStartDate: document.getElementById('modal-start-date'),
  modalEndDate: document.getElementById('modal-end-date'),
  modalRating: document.getElementById('modal-rating'),
  reviewDisplayBox: document.getElementById('review-display-box'),
  reviewContentText: document.getElementById('review-content-text'),
  reviewEditForm: document.getElementById('review-edit-form'),
  reviewTextarea: document.getElementById('review-textarea'),
  btnWriteReview: document.getElementById('btn-write-review'),
  btnEditReview: document.getElementById('btn-edit-review'),
  btnDeleteReview: document.getElementById('btn-delete-review'),
  btnSaveReview: document.getElementById('btn-save-review'),
  btnCancelReviewEdit: document.getElementById('btn-cancel-review-edit'),
  
  // Recommendation elements
  tasteAnalysisCard: document.getElementById('taste-analysis-card'),
  recsContainer: document.getElementById('recs-container'),
  
  // Toast container
  toastContainer: document.getElementById('toast-container')
};

// --- Toast Notification ---
function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  let iconSvg = '';
  if (type === 'success') {
    iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
  } else {
    iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;
  }
  
  toast.innerHTML = `
    <div class="toast-icon">${iconSvg}</div>
    <div class="toast-message">${message}</div>
  `;
  
  dom.toastContainer.appendChild(toast);
  
  // Animate and remove
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(20px)';
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 2500);
}

// --- Routing / Tab Navigation ---
function navigateTo(sectionId) {
  state.currentSection = sectionId;
  
  // Update active section DOM
  dom.sections.forEach(sec => {
    if (sec.id === sectionId) {
      sec.classList.add('active');
    } else {
      sec.classList.remove('active');
    }
  });
  
  // Update active nav menu link
  dom.navLinks.forEach(link => {
    const parent = link.parentElement;
    if (link.getAttribute('data-section') === sectionId) {
      parent.classList.add('active');
    } else {
      parent.classList.remove('active');
    }
  });
  
  // Close mobile menu if open
  dom.navMenu.classList.remove('active');
  
  // Trigger logic related to specific section loads
  if (sectionId === 'library') {
    renderBooksList();
  } else if (sectionId === 'recommendations') {
    renderRecommendations();
  }
  
  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// --- Book Card SVG Helpers ---
function getStarRatingHTML(rating) {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    if (i <= rating) {
      // Filled star
      html += `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`;
    } else {
      // Empty star
      html += `<svg class="empty" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>`;
    }
  }
  return html;
}

// --- Library rendering (Search, Sort, Display) ---
function renderBooksList() {
  const searchQuery = dom.searchInput.value.toLowerCase().trim();
  const sortBy = dom.sortSelect.value;
  
  // 1. Filter
  let filtered = state.books.filter(book => {
    return book.title.toLowerCase().includes(searchQuery) || 
           book.author.toLowerCase().includes(searchQuery) ||
           book.genre.toLowerCase().includes(searchQuery);
  });
  
  // 2. Sort
  filtered.sort((a, b) => {
    if (sortBy === 'title') {
      return a.title.localeCompare(b.title, 'ko');
    } else if (sortBy === 'rating') {
      if (b.rating !== a.rating) {
        return b.rating - a.rating; // Highest rating first
      }
      return b.createdAt - a.createdAt; // Tie-breaker: newest first
    } else { // default: 'recent'
      return b.createdAt - a.createdAt; // Newest first
    }
  });
  
  // 3. Render
  dom.bookGrid.innerHTML = '';
  
  if (filtered.length === 0) {
    dom.bookGrid.innerHTML = `
      <div class="no-books-state">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path>
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>
        </svg>
        <p>${searchQuery ? '검색 결과에 맞는 도서가 없습니다.' : '등록된 도서 기록이 없습니다. 새로운 책을 등록해보세요!'}</p>
        ${!searchQuery ? `<button class="btn btn-primary" onclick="navigateTo('register')">책 등록하러 가기</button>` : ''}
      </div>
    `;
    return;
  }
  
  filtered.forEach(book => {
    const card = document.createElement('div');
    card.className = 'book-card';
    
    const coverGradient = getDeterministicGradient(book.title);
    const starHTML = getStarRatingHTML(book.rating);
    const reviewBtnText = book.review ? '감상 보기' : '감상 쓰기';
    const reviewBtnIcon = book.review ? 
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>` :
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path></svg>`;
    
    card.innerHTML = `
      <div class="book-cover" style="background: ${coverGradient}">
        <span class="cover-decor">${book.genre}</span>
        <h3 class="cover-title">${book.title}</h3>
        <p class="cover-author">${book.author}</p>
      </div>
      <div class="book-card-body">
        <div class="book-meta-list">
          <div class="meta-item">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2zm-7 5h5v5h-5z"/></svg>
            <span>독서 기간: ${book.startDate || '미지정'} ~ ${book.endDate || '미지정'}</span>
          </div>
          <div class="meta-item">
            <div class="card-rating">
              ${starHTML}
            </div>
          </div>
        </div>
        <div class="book-card-footer">
          <button class="btn-card-action btn-view-review" onclick="openReviewModal('${book.id}')">
            ${reviewBtnIcon}
            <span>${reviewBtnText}</span>
          </button>
          <button class="btn-card-action btn-delete-book" onclick="deleteBook('${book.id}')" title="도서 삭제">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
          </button>
        </div>
      </div>
    `;
    dom.bookGrid.appendChild(card);
  });
}

// --- Delete book record ---
window.deleteBook = function(id) {
  if (confirm("정말로 이 독서 기록을 삭제하시겠습니까? 등록된 감상 내용도 함께 삭제됩니다.")) {
    state.books = state.books.filter(b => b.id !== id);
    saveBooksToStorage();
    renderBooksList();
    showToast("독서 기록이 성공적으로 삭제되었습니다.", "success");
  }
};

// --- Modal Action for Reading Thoughts (Review) ---
window.openReviewModal = function(id) {
  const book = state.books.find(b => b.id === id);
  if (!book) return;
  
  state.selectedBookId = id;
  
  // Set cover gradient
  dom.modalHeader.style.background = getDeterministicGradient(book.title);
  
  // Set book texts
  dom.modalTitle.textContent = book.title;
  dom.modalAuthor.textContent = book.author;
  dom.modalGenreTag.textContent = book.genre;
  dom.modalStartDate.textContent = book.startDate || '미지정';
  dom.modalEndDate.textContent = book.endDate || '미지정';
  
  // Rating stars
  dom.modalRating.innerHTML = getStarRatingHTML(book.rating);
  
  // Review contents display
  showReviewTextMode(book);
  
  // Active modal
  dom.modalOverlay.classList.add('active');
  document.body.style.overflow = 'hidden'; // prevent bg scroll
};

function showReviewTextMode(book) {
  dom.reviewEditForm.classList.remove('active');
  dom.reviewDisplayBox.style.display = 'flex';
  
  if (book.review) {
    dom.reviewContentText.textContent = book.review;
    dom.reviewContentText.classList.remove('review-content-empty');
    dom.btnWriteReview.style.display = 'none';
    dom.btnEditReview.style.display = 'inline-block';
    dom.btnDeleteReview.style.display = 'inline-block';
  } else {
    dom.reviewContentText.textContent = '아직 작성된 독서 감상이 없습니다. 아래의 작성 버튼을 눌러 소중한 느낌을 기록해보세요!';
    dom.reviewContentText.classList.add('review-content-empty');
    dom.btnWriteReview.style.display = 'inline-block';
    dom.btnEditReview.style.display = 'none';
    dom.btnDeleteReview.style.display = 'none';
  }
}

function showReviewEditMode(book) {
  dom.reviewDisplayBox.style.display = 'none';
  dom.reviewEditForm.classList.add('active');
  dom.reviewTextarea.value = book.review || '';
  dom.reviewTextarea.focus();
}

function closeModal() {
  dom.modalOverlay.classList.remove('active');
  document.body.style.overflow = ''; // restore bg scroll
  state.selectedBookId = null;
}

// --- Recommendations Engine ---
function renderRecommendations() {
  // 1. Analyze high rated books (rating >= 4)
  const highRatedBooks = state.books.filter(b => b.rating >= 4);
  
  if (highRatedBooks.length === 0) {
    // Show empty state for recommendations
    dom.tasteAnalysisCard.innerHTML = `
      <div class="taste-title">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
        <span>취향 분석 미완료</span>
      </div>
      <p style="font-size: 0.9rem; color: var(--text-secondary); line-height: 1.6; font-weight: 300;">
        별점이 <strong>4점 이상</strong>인 도서 기록을 기반으로 취향을 분석합니다.<br><br>
        독서 기록에서 높게 평가한 책을 늘려 매력적인 추천 도서를 확인해 보세요!
      </p>
    `;
    
    dom.recsContainer.innerHTML = `
      <div class="no-books-state" style="padding: 5rem 2rem;">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <p>평가 별점 4점 이상의 도서가 없습니다. 먼저 책을 등록하고 좋은 별점을 매겨보세요.</p>
        <button class="btn btn-primary" onclick="navigateTo('register')">책 등록 및 별점 주기</button>
      </div>
    `;
    return;
  }
  
  // 2. Count genres and calculate percentages
  const genreCounts = {};
  highRatedBooks.forEach(book => {
    genreCounts[book.genre] = (genreCounts[book.genre] || 0) + 1;
  });
  
  const totalHighRatedCount = highRatedBooks.length;
  
  // Find top genre(s)
  let topGenre = '';
  let maxCount = 0;
  for (const genre in genreCounts) {
    if (genreCounts[genre] > maxCount) {
      maxCount = genreCounts[genre];
      topGenre = genre;
    }
  }
  
  const topGenrePercent = Math.round((maxCount / totalHighRatedCount) * 100);
  
  // 3. Render taste analysis list (left panel)
  // Get unique genres in recommendation database
  const allAvailableGenres = Object.keys(RECOMMENDATION_DB);
  
  let statsHTML = `<div class="taste-title">
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/></svg>
    <span>선호 독서 장르 분석</span>
  </div>
  <div class="genre-stats-list">`;
  
  // Sort genres by count desc
  const sortedGenres = Object.keys(genreCounts).sort((a, b) => genreCounts[b] - genreCounts[a]);
  
  sortedGenres.forEach(genre => {
    const count = genreCounts[genre];
    const pct = Math.round((count / totalHighRatedCount) * 100);
    statsHTML += `
      <div class="genre-stat-item">
        <div class="genre-stat-header">
          <span class="genre-stat-name">${genre}</span>
          <span class="genre-stat-count">${count}권 (${pct}%)</span>
        </div>
        <div class="genre-progress-bar">
          <div class="genre-progress-fill" data-width="${pct}%"></div>
        </div>
      </div>
    `;
  });
  
  statsHTML += `</div>`;
  dom.tasteAnalysisCard.innerHTML = statsHTML;
  
  // Animate progress bars trigger
  setTimeout(() => {
    const fills = dom.tasteAnalysisCard.querySelectorAll('.genre-progress-fill');
    fills.forEach(fill => {
      fill.style.width = fill.getAttribute('data-width');
    });
  }, 100);
  
  // 4. Match recommendation books (right panel)
  const recBooks = RECOMMENDATION_DB[topGenre] || [];
  
  if (recBooks.length === 0) {
    dom.recsContainer.innerHTML = `
      <div class="no-books-state" style="padding: 5rem 2rem;">
        <p>해당 장르의 추천 도서가 준비되지 않았습니다. 다른 장르의 도서를 평가해 보세요.</p>
      </div>
    `;
    return;
  }
  
  // Get user's latest book read in this genre to customize the recommendation reason
  const sameGenreBooks = highRatedBooks.filter(b => b.genre === topGenre);
  const latestReadTitle = sameGenreBooks[sameGenreBooks.length - 1].title;
  
  let recsHTML = `
    <div class="recs-header-box">
      <div class="recs-header-icon">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
      </div>
      <div class="recs-header-text">
        <h3>회원님의 맞춤 장르 추천: <strong>${topGenre}</strong></h3>
        <p>별점 4점 이상 도서 중 ${topGenrePercent}%가 이 장르에 집중되어 있습니다. 어울리는 추천작 ${recBooks.length}권을 제안합니다.</p>
      </div>
    </div>
    <div class="rec-books-grid">
  `;
  
  recBooks.forEach(book => {
    const coverGradient = getDeterministicGradient(book.title);
    
    // Tailor reason dynamically to make it premium
    const dynamicReason = `회원님이 훌륭하게 평가하신 '${latestReadTitle}'(와)과 동일한 <strong>[${topGenre}]</strong> 분야의 최고 베스트셀러입니다. ${book.reason}`;
    
    recsHTML += `
      <div class="rec-book-card">
        <div class="rec-book-cover" style="background: ${coverGradient}">
          <span class="rec-book-genre">${topGenre}</span>
          <h4 class="rec-book-title">${book.title}</h4>
          <p class="rec-book-author">${book.author}</p>
        </div>
        <div class="rec-book-details">
          <p class="rec-description">${book.description}</p>
          <div class="rec-reason-box">
            <div class="rec-reason-title">Book Mate 추천 사유</div>
            <div class="rec-reason-text">${dynamicReason}</div>
          </div>
        </div>
      </div>
    `;
  });
  
  recsHTML += `</div>`;
  dom.recsContainer.innerHTML = recsHTML;
}

// --- Event Listeners Setup ---
function setupEventListeners() {
  // Mobile menu toggle
  dom.mobileMenuToggle.addEventListener('click', () => {
    dom.navMenu.classList.toggle('active');
  });
  
  // Navigation tabs routing
  dom.navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const targetSection = link.getAttribute('data-section');
      navigateTo(targetSection);
    });
  });
  
  // Start button on Hero
  dom.btnStart.addEventListener('click', () => {
    navigateTo('library');
  });
  
  // Form submission (Add book)
  dom.registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const title = document.getElementById('book-title').value.trim();
    const author = document.getElementById('book-author').value.trim();
    const genre = document.getElementById('book-genre').value;
    const startDate = document.getElementById('book-start-date').value;
    const endDate = document.getElementById('book-end-date').value;
    
    // Get checked rating star value
    const ratingRadio = dom.registerForm.querySelector('input[name="rating"]:checked');
    const rating = ratingRadio ? parseInt(ratingRadio.value) : 0;
    
    // Basic Form validation
    if (!title || !author || !genre) {
      showToast("제목, 저자, 장르는 필수 입력 필드입니다.", "error");
      return;
    }
    
    if (rating === 0) {
      showToast("평가 별점을 선택해 주세요(1~5점).", "error");
      return;
    }
    
    // Date integrity validation
    if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
      showToast("독서 시작일이 독서 종료일보다 늦을 수 없습니다.", "error");
      return;
    }
    
    // Create new book record object
    const newBook = {
      id: 'book-' + Date.now(),
      title,
      author,
      genre,
      startDate,
      endDate,
      rating,
      review: '',
      createdAt: Date.now()
    };
    
    state.books.push(newBook);
    saveBooksToStorage();
    
    // Toast and UI updates
    showToast(`'${title}' 도서가 성공적으로 등록되었습니다.`, "success");
    dom.registerForm.reset();
    
    // Redirect to Library tab to show updated cards
    navigateTo('library');
  });
  
  // Close Modal triggers
  dom.modalCloseBtn.addEventListener('click', closeModal);
  dom.modalOverlay.addEventListener('click', (e) => {
    if (e.target === dom.modalOverlay) {
      closeModal();
    }
  });
  
  // Real-time Search handling
  dom.searchInput.addEventListener('input', () => {
    renderBooksList();
  });
  
  // Sort select changes
  dom.sortSelect.addEventListener('change', () => {
    renderBooksList();
  });
  
  // Modal Review Actions
  dom.btnWriteReview.addEventListener('click', () => {
    const book = state.books.find(b => b.id === state.selectedBookId);
    if (book) showReviewEditMode(book);
  });
  
  dom.btnEditReview.addEventListener('click', () => {
    const book = state.books.find(b => b.id === state.selectedBookId);
    if (book) showReviewEditMode(book);
  });
  
  dom.btnCancelReviewEdit.addEventListener('click', () => {
    const book = state.books.find(b => b.id === state.selectedBookId);
    if (book) showReviewTextMode(book);
  });
  
  dom.btnSaveReview.addEventListener('click', () => {
    const book = state.books.find(b => b.id === state.selectedBookId);
    if (!book) return;
    
    const reviewText = dom.reviewTextarea.value.trim();
    
    book.review = reviewText;
    saveBooksToStorage();
    showReviewTextMode(book);
    
    // Update active UI lists
    renderBooksList();
    showToast("감상 평이 저장되었습니다.", "success");
  });
  
  dom.btnDeleteReview.addEventListener('click', () => {
    const book = state.books.find(b => b.id === state.selectedBookId);
    if (!book) return;
    
    if (confirm("정말로 이 감상 평을 삭제하시겠습니까?")) {
      book.review = '';
      saveBooksToStorage();
      showReviewTextMode(book);
      
      // Update UI
      renderBooksList();
      showToast("감상 평이 삭제되었습니다.", "success");
    }
  });
}

// --- Initialize App ---
function init() {
  loadBooksFromStorage();
  setupEventListeners();
  navigateTo('home');
}

// Run init on DOM content load
document.addEventListener('DOMContentLoaded', init);
