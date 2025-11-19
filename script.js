// App State
let notes = [
    {
        id: '1',
        title: 'Welcome to AI SmartNotes',
        content: 'Experience the future of note-taking with AI-powered features, smart organization, and beautiful design.',
        category: 'General',
        tags: ['welcome', 'intro'],
        isFavorite: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        aiSuggestions: ['Add more details', 'Create a todo list', 'Expand on key points']
    }
];

let currentNote = null;
let viewMode = 'grid';
let selectedCategory = 'All';
let searchQuery = '';
let isDarkTheme = false;

const categories = ['All', 'General', 'Work', 'Personal', 'Ideas', 'Research'];

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    attachEventListeners();
    initializeKeyboardShortcuts();
    updateTagFilter();
});

function initializeApp() {
    loadFromLocalStorage();
    renderCategories();
    updateStats();
    renderNotes();
    updateAIInsights();
}

function attachEventListeners() {
    document.getElementById('newNoteBtn').addEventListener('click', createNewNote);
    document.getElementById('viewToggleBtn').addEventListener('click', toggleViewMode);
    document.getElementById('searchInput').addEventListener('input', 
        debounce((e) => {
            searchQuery = e.target.value;
            renderNotes();
        }, 300)
    );
    document.getElementById('aiAssistantBtn').addEventListener('click', toggleAIAssistant);
    document.getElementById('closeAssistantBtn').addEventListener('click', toggleAIAssistant);
    document.getElementById('editorOverlay').addEventListener('click', (e) => {
        if (e.target.id === 'editorOverlay') {
            closeEditor();
        }
    });
    document.getElementById('tagInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            addTag();
        }
    });
    document.getElementById('aiInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleAIQuery();
        }
    });

    // Advanced filters
    document.getElementById('filterFavorites')?.addEventListener('change', renderNotes);
    document.getElementById('filterRecent')?.addEventListener('change', renderNotes);
    document.getElementById('tagFilter')?.addEventListener('change', renderNotes);

    // Click outside to close advanced filters
    document.addEventListener('click', (e) => {
        const advancedFilters = document.getElementById('advancedFilters');
        const searchInput = document.getElementById('searchInput');
        if (advancedFilters && !advancedFilters.contains(e.target) && !searchInput.contains(e.target)) {
            advancedFilters.classList.add('hidden');
        }
    });

    // Show advanced filters on search focus
    document.getElementById('searchInput').addEventListener('focus', () => {
        const advancedFilters = document.getElementById('advancedFilters');
        if (advancedFilters) {
            advancedFilters.classList.remove('hidden');
        }
    });
}

// Data Persistence
function saveToLocalStorage() {
    localStorage.setItem('ai-smartnotes-data', JSON.stringify({
        notes: notes,
        settings: {
            viewMode: viewMode,
            selectedCategory: selectedCategory,
            isDarkTheme: isDarkTheme
        }
    }));
}

function loadFromLocalStorage() {
    const saved = localStorage.getItem('ai-smartnotes-data');
    if (saved) {
        try {
            const data = JSON.parse(saved);
            notes = data.notes || [];
            viewMode = data.settings?.viewMode || 'grid';
            selectedCategory = data.settings?.selectedCategory || 'All';
            isDarkTheme = data.settings?.isDarkTheme || false;
            
            if (isDarkTheme) {
                document.body.classList.add('dark');
            }
        } catch (error) {
            console.error('Error loading saved data:', error);
        }
    }
}

// Categories
function renderCategories() {
    const container = document.getElementById('categoriesContainer');
    container.innerHTML = categories.map((category, index) => `
        <button class="category-btn ${selectedCategory === category ? 'active' : ''}" 
                onclick="selectCategory('${category}')"
                style="animation-delay: ${0.3 + index * 0.05}s">
            <svg class="category-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
            </svg>
            <span class="category-label">${category}</span>
        </button>
    `).join('');
}

function selectCategory(category) {
    selectedCategory = category;
    renderCategories();
    renderNotes();
    saveToLocalStorage();
}

// Stats
function updateStats() {
    document.getElementById('totalNotesCount').textContent = notes.length;
    document.getElementById('favoritesCount').textContent = notes.filter(n => n.isFavorite).length;
}

function updateAIInsights() {
    const categoryCounts = {};
    notes.forEach(note => {
        categoryCounts[note.category] = (categoryCounts[note.category] || 0) + 1;
    });
    
    let mostActiveCategory = 'General';
    let maxCount = 0;
    
    Object.entries(categoryCounts).forEach(([category, count]) => {
        if (count > maxCount) {
            maxCount = count;
            mostActiveCategory = category;
        }
    });
    
    const percentage = notes.length > 0 ? Math.round((maxCount / notes.length) * 100) : 0;
    document.getElementById('mostActiveCategory').textContent = `${mostActiveCategory} (${percentage}%)`;
}

// Notes Rendering
function renderNotes() {
    const container = document.getElementById('notesContainer');
    const filteredNotes = getFilteredNotes();

    if (filteredNotes.length === 0) {
        container.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1;">
                <svg class="empty-icon" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44 2.5 2.5 0 0 1-2.96-3.08 3 3 0 0 1-.34-5.58 2.5 2.5 0 0 1 1.32-4.24 2.5 2.5 0 0 1 1.98-3A2.5 2.5 0 0 1 9.5 2Z"></path>
                </svg>
                <h2 class="empty-title">No notes found</h2>
                <p class="empty-text">Create your first AI-powered note</p>
                <button class="gradient-btn" onclick="createNewNote()">
                    <svg class="icon-small btn-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M5 12h14"></path>
                        <path d="M12 5v14"></path>
                    </svg>
                    Create Note
                </button>
            </div>
        `;
        return;
    }

    container.className = `notes-container ${viewMode === 'grid' ? 'notes-grid' : 'notes-list'}`;
    container.innerHTML = filteredNotes.map((note, index) => createNoteCard(note, index)).join('');
}

function getFilteredNotes() {
    const favoritesOnly = document.getElementById('filterFavorites')?.checked || false;
    const recentOnly = document.getElementById('filterRecent')?.checked || false;
    const selectedTag = document.getElementById('tagFilter')?.value || '';
    
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    return notes.filter(note => {
        const matchesSearch = note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            note.content.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = selectedCategory === 'All' || note.category === selectedCategory;
        const matchesFavorites = !favoritesOnly || note.isFavorite;
        const matchesRecent = !recentOnly || new Date(note.createdAt) >= sevenDaysAgo;
        const matchesTag = !selectedTag || note.tags.includes(selectedTag);
        
        return matchesSearch && matchesCategory && matchesFavorites && matchesRecent && matchesTag;
    });
}

function createNoteCard(note, index) {
    return `
        <div class="note-card ${viewMode === 'list' ? 'note-card-list' : ''}" 
             onclick="openEditor('${note.id}')"
             style="animation-delay: ${index * 0.05}s">
            <div class="note-card-content">
                <div class="note-header">
                    <h3 class="note-title">${escapeHtml(note.title)}</h3>
                    <button class="favorite-btn" onclick="event.stopPropagation(); toggleFavorite('${note.id}')">
                        <svg class="star-icon ${note.isFavorite ? 'star-filled' : ''}" width="16" height="16" viewBox="0 0 24 24" fill="${note.isFavorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                        </svg>
                    </button>
                </div>
                <p class="note-content">${escapeHtml(note.content || 'No content')}</p>
                <div class="note-tags">
                    <span class="note-category">${escapeHtml(note.category)}</span>
                    ${note.tags.map(tag => `
                        <span class="note-tag">
                            <svg class="tag-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"></path>
                                <line x1="7" y1="7" x2="7.01" y2="7"></line>
                            </svg>
                            ${escapeHtml(tag)}
                        </span>
                    `).join('')}
                </div>
                <div class="note-footer">
                    <div class="note-date">
                        <svg class="date-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                            <line x1="16" y1="2" x2="16" y2="6"></line>
                            <line x1="8" y1="2" x2="8" y2="6"></line>
                            <line x1="3" y1="10" x2="21" y2="10"></line>
                        </svg>
                        ${new Date(note.createdAt).toLocaleDateString()}
                    </div>
                    <div class="note-actions">
                        <button class="delete-btn" onclick="event.stopPropagation(); deleteNote('${note.id}')">
                            <svg class="delete-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Note Operations
function createNewNote() {
    const newNote = {
        id: Date.now().toString(),
        title: 'Untitled Note',
        content: '',
        category: 'General',
        tags: [],
        isFavorite: false,
        createdAt: new Date(),
        updatedAt: new Date(),
        aiSuggestions: []
    };
    notes.unshift(newNote);
    updateStats();
    updateAIInsights();
    renderNotes();
    saveToLocalStorage();
    openEditor(newNote.id);
    showToast('New note created!', 'success');
}

function openEditor(noteId) {
    const note = notes.find(n => n.id === noteId);
    if (!note) return;

    currentNote = note;
    document.getElementById('noteTitle').value = note.title;
    document.getElementById('noteContent').value = note.content;
    document.getElementById('noteCategory').value = note.category;
    renderTags();
    renderNoteSuggestions(note.aiSuggestions);
    document.getElementById('editorOverlay').classList.remove('hidden');
    updateTagFilter();
}

function closeEditor() {
    document.getElementById('editorOverlay').classList.add('hidden');
    currentNote = null;
}

function saveNote() {
    if (!currentNote) return;

    currentNote.title = document.getElementById('noteTitle').value;
    currentNote.content = document.getElementById('noteContent').value;
    currentNote.category = document.getElementById('noteCategory').value;
    currentNote.updatedAt = new Date();

    updateStats();
    updateAIInsights();
    renderNotes();
    saveToLocalStorage();
    showToast('Note saved successfully!', 'success');
}

function deleteNote(noteId) {
    if (confirm('Are you sure you want to delete this note?')) {
        notes = notes.filter(n => n.id !== noteId);
        updateStats();
        updateAIInsights();
        renderNotes();
        saveToLocalStorage();
        showToast('Note deleted!', 'success');
    }
}

function toggleFavorite(noteId) {
    const note = notes.find(n => n.id === noteId);
    if (note) {
        note.isFavorite = !note.isFavorite;
        updateStats();
        renderNotes();
        saveToLocalStorage();
        showToast(note.isFavorite ? 'Added to favorites!' : 'Removed from favorites!', 'success');
    }
}

// Tags
function addTag() {
    const input = document.getElementById('tagInput');
    const tag = input.value.trim();
    
    if (tag && currentNote && !currentNote.tags.includes(tag)) {
        currentNote.tags.push(tag);
        input.value = '';
        renderTags();
        updateTagFilter();
        saveToLocalStorage();
    }
}

function removeTag(tag) {
    if (currentNote) {
        currentNote.tags = currentNote.tags.filter(t => t !== tag);
        renderTags();
        updateTagFilter();
        saveToLocalStorage();
    }
}

function renderTags() {
    if (!currentNote) return;
    
    const container = document.getElementById('tagsDisplay');
    if (currentNote.tags.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = currentNote.tags.map(tag => `
        <span class="display-tag">
            ${escapeHtml(tag)}
            <button class="remove-tag-btn" onclick="removeTag('${escapeHtml(tag)}')">
                <svg class="remove-tag-icon" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M18 6 6 18"></path>
                    <path d="m6 6 12 12"></path>
                </svg>
            </button>
        </span>
    `).join('');
}

function updateTagFilter() {
    const allTags = [...new Set(notes.flatMap(note => note.tags))];
    const tagFilter = document.getElementById('tagFilter');
    
    if (tagFilter) {
        tagFilter.innerHTML = '<option value="">All Tags</option>' + 
            allTags.map(tag => `<option value="${escapeHtml(tag)}">${escapeHtml(tag)}</option>`).join('');
    }
}

// Rich Text Editor
function formatText(format) {
    const textarea = document.getElementById('noteContent');
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = textarea.value.substring(start, end);
    
    const formats = {
        bold: `**${selectedText}**`,
        italic: `*${selectedText}*`,
        underline: `__${selectedText}__`
    };
    
    if (formats[format]) {
        textarea.value = textarea.value.substring(0, start) + 
                         formats[format] + 
                         textarea.value.substring(end);
        
        textarea.focus();
        textarea.setSelectionRange(start + 2, end + 2);
    }
}

function insertBulletList() {
    const textarea = document.getElementById('noteContent');
    const start = textarea.selectionStart;
    
    textarea.value = textarea.value.substring(0, start) + '\n• ' + textarea.value.substring(start);
    textarea.focus();
    textarea.setSelectionRange(start + 3, start + 3);
}

function insertNumberedList() {
    const textarea = document.getElementById('noteContent');
    const start = textarea.selectionStart;
    
    textarea.value = textarea.value.substring(0, start) + '\n1. ' + textarea.value.substring(start);
    textarea.focus();
    textarea.setSelectionRange(start + 4, start + 4);
}

// AI Suggestions
function generateNoteSuggestions() {
    if (!currentNote) return;

    const suggestions = [
        'Consider adding action items to this note',
        'Break down complex ideas into bullet points',
        'Add relevant examples to support your points',
        'Create a summary section at the top',
        'Link related concepts together'
    ];

    currentNote.aiSuggestions = getContextAwareSuggestions().slice(0, 3);
    renderNoteSuggestions(currentNote.aiSuggestions);
    saveToLocalStorage();
}

async function generateRealAISuggestions() {
    if (!currentNote) return;
    
    try {
        const suggestionsContainer = document.getElementById('noteSuggestions');
        suggestionsContainer.innerHTML = '<p class="loading-suggestions">Generating AI suggestions...</p>';
        
        const response = await mockAIApiCall(currentNote.content);
        
        currentNote.aiSuggestions = response.suggestions;
        renderNoteSuggestions(currentNote.aiSuggestions);
        saveToLocalStorage();
        showToast('AI suggestions generated!', 'success');
    } catch (error) {
        console.error('AI suggestion error:', error);
        document.getElementById('noteSuggestions').innerHTML = 
            '<p class="error-suggestions">Failed to generate suggestions. Please try again.</p>';
        showToast('Failed to generate suggestions', 'error');
    }
}

async function mockAIApiCall(content) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const contextSuggestions = getContextAwareSuggestions();
    const defaultSuggestions = [
        'Consider adding more specific examples to support your points',
        'This could benefit from a clear call-to-action at the end',
        'Try breaking this into smaller, more focused sections',
        'Add relevant statistics or data to strengthen your arguments'
    ];
    
    const allSuggestions = [...contextSuggestions, ...defaultSuggestions];
    return { suggestions: allSuggestions.slice(0, 3) };
}

function getContextAwareSuggestions() {
    if (!currentNote) return [];
    
    const content = currentNote.content.toLowerCase();
    const suggestions = [];
    
    if (content.includes('meeting') || content.includes('agenda')) {
        suggestions.push('Add action items and deadlines for this meeting');
    }
    
    if (content.includes('project') || content.includes('plan')) {
        suggestions.push('Break this down into phases with clear milestones');
    }
    
    if (content.split(' ').length > 200) {
        suggestions.push('Consider adding a table of contents for this long note');
    }
    
    if (content.includes('todo') || content.includes('task')) {
        suggestions.push('Prioritize tasks and add due dates');
    }
    
    return suggestions;
}

function renderNoteSuggestions(suggestions) {
    const container = document.getElementById('noteSuggestions');
    
    if (!suggestions || suggestions.length === 0) {
        container.innerHTML = '<p class="no-suggestions">Click Generate to get AI-powered suggestions</p>';
        return;
    }

    container.innerHTML = `
        <ul class="suggestions-list">
            ${suggestions.map((suggestion, idx) => `
                <li class="suggestion-item" style="animation-delay: ${idx * 0.1}s">
                    <span class="suggestion-bullet">•</span>
                    ${escapeHtml(suggestion)}
                </li>
            `).join('')}
        </ul>
    `;
}

// AI Assistant Features
function generateSummary() {
    if (!currentNote) {
        showToast('Please open a note first', 'error');
        return;
    }
    
    const content = currentNote.content;
    if (content.length < 50) {
        showToast('Note is too short to summarize', 'error');
        return;
    }
    
    // Simple summary logic - in real app, use AI
    const sentences = content.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const summary = sentences.slice(0, 2).join('. ') + '.';
    
    showToast('Summary generated!', 'success');
    
    const container = document.getElementById('suggestionsSection');
    container.innerHTML = `
        <div class="suggestions-content">
            <h3 class="suggestions-section-title">Generated Summary</h3>
            <div class="suggestion-card">
                <p class="suggestion-text">${escapeHtml(summary)}</p>
            </div>
        </div>
    `;
}

function checkGrammar() {
    showToast('Grammar check completed!', 'success');
    
    const container = document.getElementById('suggestionsSection');
    container.innerHTML = `
        <div class="suggestions-content">
            <h3 class="suggestions-section-title">Grammar Suggestions</h3>
            <div class="suggestion-card">
                <div class="suggestion-header">
                    <span class="suggestion-type">Grammar</span>
                    <button class="apply-btn" onclick="applySuggestion('Consider reviewing sentence structure for better flow.')">Apply</button>
                </div>
                <p class="suggestion-text">Consider reviewing sentence structure for better flow.</p>
            </div>
        </div>
    `;
}

function generateContentIdeas() {
    const ideas = [
        'Explore related topics and connections',
        'Consider different perspectives on the subject',
        'Add real-world examples and case studies',
        'Include relevant quotes or references'
    ];
    
    showToast('Content ideas generated!', 'success');
    
    const container = document.getElementById('suggestionsSection');
    container.innerHTML = `
        <div class="suggestions-content">
            <h3 class="suggestions-section-title">Content Ideas</h3>
            ${ideas.map((idea, index) => `
                <div class="suggestion-card" style="animation-delay: ${index * 0.1}s">
                    <div class="suggestion-header">
                        <span class="suggestion-type">Idea</span>
                        <button class="apply-btn" onclick="applySuggestion('${escapeHtml(idea)}')">Apply</button>
                    </div>
                    <p class="suggestion-text">${escapeHtml(idea)}</p>
                </div>
            `).join('')}
        </div>
    `;
}

// AI Assistant
function toggleAIAssistant() {
    const assistant = document.getElementById('aiAssistant');
    assistant.classList.toggle('hidden');
}

function generateSuggestions() {
    const suggestions = [
        { id: '1', text: 'Add a clear introduction paragraph to set context', type: 'Structure' },
        { id: '2', text: 'Break down complex concepts into smaller sections', type: 'Clarity' },
        { id: '3', text: 'Include relevant examples to illustrate key points', type: 'Enhancement' },
        { id: '4', text: 'Add a conclusion summarizing the main takeaways', type: 'Structure' }
    ];

    const container = document.getElementById('suggestionsSection');
    container.innerHTML = `
        <div class="suggestions-content">
            <h3 class="suggestions-section-title">Suggestions</h3>
            ${suggestions.map((suggestion, index) => `
                <div class="suggestion-card" style="animation-delay: ${index * 0.1}s">
                    <div class="suggestion-header">
                        <span class="suggestion-type">${escapeHtml(suggestion.type)}</span>
                        <button class="apply-btn" onclick="applySuggestion('${escapeHtml(suggestion.text)}')">Apply</button>
                    </div>
                    <p class="suggestion-text">${escapeHtml(suggestion.text)}</p>
                </div>
            `).join('')}
        </div>
    `;
}

function applySuggestion(suggestion) {
    if (currentNote) {
        const textarea = document.getElementById('noteContent');
        textarea.value += '\n\n' + suggestion;
        currentNote.content = textarea.value;
        showToast('Suggestion applied!', 'success');
    } else {
        showToast('Please open a note first', 'error');
    }
}

function handleAIQuery() {
    const input = document.getElementById('aiInput');
    if (input.value.trim()) {
        generateSuggestions();
        input.value = '';
    }
}

// View Mode
function toggleViewMode() {
    viewMode = viewMode === 'grid' ? 'list' : 'grid';
    const btn = document.getElementById('viewToggleBtn');
    
    if (viewMode === 'grid') {
        btn.innerHTML = `
            <svg class="icon-small" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="8" y1="6" x2="21" y2="6"></line>
                <line x1="8" y1="12" x2="21" y2="12"></line>
                <line x1="8" y1="18" x2="21" y2="18"></line>
                <line x1="3" y1="6" x2="3.01" y2="6"></line>
                <line x1="3" y1="12" x2="3.01" y2="12"></line>
                <line x1="3" y1="18" x2="3.01" y2="18"></line>
            </svg>
        `;
    } else {
        btn.innerHTML = `
            <svg class="icon-small" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="3" width="7" height="7"></rect>
                <rect x="14" y="3" width="7" height="7"></rect>
                <rect x="14" y="14" width="7" height="7"></rect>
                <rect x="3" y="14" width="7" height="7"></rect>
            </svg>
        `;
    }
    
    renderNotes();
    saveToLocalStorage();
}

// Keyboard Shortcuts
function initializeKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + N: New note
        if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
            e.preventDefault();
            createNewNote();
        }
        
        // Ctrl/Cmd + K: Focus search
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            document.getElementById('searchInput').focus();
        }
        
        // Ctrl/Cmd + S: Save note (when editor open)
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
            e.preventDefault();
            if (currentNote) saveNote();
        }
        
        // Escape: Close modals
        if (e.key === 'Escape') {
            if (!document.getElementById('editorOverlay').classList.contains('hidden')) {
                closeEditor();
            }
            if (!document.getElementById('aiAssistant').classList.contains('hidden')) {
                toggleAIAssistant();
            }
            if (!document.getElementById('keyboardShortcuts').classList.contains('hidden')) {
                toggleShortcuts();
            }
        }
        
        // ?: Show keyboard shortcuts
        if (e.key === '?') {
            e.preventDefault();
            toggleShortcuts();
        }
    });
}

function toggleShortcuts() {
    const shortcuts = document.getElementById('keyboardShortcuts');
    shortcuts.classList.toggle('hidden');
}

// Export/Import
function exportNotes() {
    const dataStr = JSON.stringify(notes, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    
    const link = document.createElement('a');
    link.href = URL.createObjectURL(dataBlob);
    link.download = `ai-smartnotes-${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    showToast('Notes exported successfully!', 'success');
}

function importNotes(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const importedNotes = JSON.parse(e.target.result);
            if (Array.isArray(importedNotes)) {
                notes = importedNotes;
                updateStats();
                updateAIInsights();
                renderNotes();
                saveToLocalStorage();
                showToast('Notes imported successfully!', 'success');
            } else {
                throw new Error('Invalid file format');
            }
        } catch (error) {
            showToast('Error importing notes: Invalid file format', 'error');
        }
    };
    reader.readAsText(file);
    
    // Reset file input
    event.target.value = '';
}

// Theme Toggle
function toggleTheme() {
    isDarkTheme = !isDarkTheme;
    document.body.classList.toggle('dark', isDarkTheme);
    saveToLocalStorage();
    showToast(isDarkTheme ? 'Dark theme enabled' : 'Light theme enabled', 'success');
}

// Sharing
function shareNote(noteId) {
    const note = notes.find(n => n.id === noteId);
    if (!note) return;
    
    const shareData = {
        title: note.title,
        text: note.content.substring(0, 100) + '...',
        url: window.location.href
    };
    
    if (navigator.share) {
        navigator.share(shareData)
            .then(() => showToast('Note shared successfully!', 'success'))
            .catch(() => showToast('Share cancelled', 'info'));
    } else {
        // Fallback: copy to clipboard
        navigator.clipboard.writeText(`${note.title}\n\n${note.content}`)
            .then(() => showToast('Note copied to clipboard!', 'success'))
            .catch(() => showToast('Failed to copy note', 'error'));
    }
}

// Utility Functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}