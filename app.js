/**
 * EduSphere Student Management Dashboard
 * Client-Side JavaScript Application
 * Handles: Form Validation, CRUD REST API calls, UI themes, and Toasts.
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- Application State ---
    let students = [];
    let isUpdating = false;
    let studentIdToDelete = null;

    // --- DOM Elements ---
    const appHtml = document.documentElement;
    const themeToggleBtn = document.getElementById('theme-toggle');
    
    // Form Elements
    const studentForm = document.getElementById('student-form');
    const studentIdInput = document.getElementById('student-id');
    const nameInput = document.getElementById('student-name');
    const emailInput = document.getElementById('student-email');
    const mobileInput = document.getElementById('student-mobile');
    const courseSelect = document.getElementById('student-course');
    const btnSubmit = document.getElementById('btn-submit');
    const submitText = document.getElementById('submit-text');
    const btnCancel = document.getElementById('btn-cancel');
    const formTitle = document.getElementById('form-title');
    const formSubtitle = document.getElementById('form-subtitle');
    const formIcon = document.getElementById('form-icon');

    // List and Search
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search');
    const studentsList = document.getElementById('students-list');
    const emptyState = document.getElementById('empty-state');
    
    // Stats & Indicators
    const statTotalCount = document.getElementById('stat-total-count');
    const statCoursesCount = document.getElementById('stat-courses-count');
    const dbIndicator = document.getElementById('db-indicator');
    const dbModeText = document.getElementById('db-mode-text');
    
    // Modal Elements
    const confirmModal = document.getElementById('confirm-modal');
    const modalCancelBtn = document.getElementById('modal-cancel-btn');
    const modalDeleteBtn = document.getElementById('modal-delete-btn');
    const deleteStudentName = document.getElementById('delete-student-name');
    
    // Toast Container
    const toastContainer = document.getElementById('toast-container');

    // --- 1. Theme Configuration ---
    // Load persisted theme or default to system dark preference
    const savedTheme = localStorage.getItem('theme') || 'dark';
    appHtml.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);

    themeToggleBtn.addEventListener('click', () => {
        const currentTheme = appHtml.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        appHtml.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme);
        showToast('Theme Changed', `Switched to ${newTheme} mode successfully!`, 'success');
    });

    function updateThemeIcon(theme) {
        const icon = themeToggleBtn.querySelector('i');
        if (theme === 'dark') {
            icon.className = 'fa-solid fa-sun';
            themeToggleBtn.style.color = '#eab308'; // glowing yellow sun
        } else {
            icon.className = 'fa-solid fa-moon';
            themeToggleBtn.style.color = '';
        }
    }

    // --- 2. Live Front-End Validations ---
    const validators = {
        name: (val) => {
            const trimmed = val.trim();
            if (!trimmed) return "Student name is required.";
            if (trimmed.length < 2) return "Name must be at least 2 characters.";
            if (!/^[a-zA-Z\s]+$/.test(trimmed)) return "Name can only contain alphabets and spaces.";
            return null; // Valid
        },
        email: (val) => {
            const trimmed = val.trim();
            if (!trimmed) return "Email address is required.";
            const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
            if (!emailRegex.test(trimmed)) return "Please enter a valid email address.";
            return null; // Valid
        },
        mobile: (val) => {
            const trimmed = val.trim();
            if (!trimmed) return "Mobile number is required.";
            if (!/^\+?[0-9]{10,15}$/.test(trimmed)) return "Mobile must be 10-15 digits (optional '+' prefix).";
            return null; // Valid
        },
        course: (val) => {
            if (!val || val === "") return "Course selection is required.";
            return null; // Valid
        }
    };

    // Attach real-time validation event listeners
    const fieldsToValidate = [
        { input: nameInput, key: 'name', group: 'group-name', errorLbl: 'error-name' },
        { input: emailInput, key: 'email', group: 'group-email', errorLbl: 'error-email' },
        { input: mobileInput, key: 'mobile', group: 'group-mobile', errorLbl: 'error-mobile' },
        { input: courseSelect, key: 'course', group: 'group-course', errorLbl: 'error-course' }
    ];

    fieldsToValidate.forEach(({ input, key, group, errorLbl }) => {
        const validateHandler = () => {
            const error = validators[key](input.value);
            const groupEl = document.getElementById(group);
            const errorEl = document.getElementById(errorLbl);
            
            if (error) {
                groupEl.classList.remove('is-valid');
                groupEl.classList.add('is-invalid');
                errorEl.textContent = error;
                return false;
            } else {
                groupEl.classList.remove('is-invalid');
                groupEl.classList.add('is-valid');
                errorEl.textContent = '';
                return true;
            }
        };

        input.addEventListener('input', validateHandler);
        input.addEventListener('blur', validateHandler);
        if (input.tagName === 'SELECT') {
            input.addEventListener('change', validateHandler);
        }
    });

    function validateFullForm() {
        let isFormValid = true;
        fieldsToValidate.forEach(({ input, key, group, errorLbl }) => {
            const error = validators[key](input.value);
            const groupEl = document.getElementById(group);
            const errorEl = document.getElementById(errorLbl);
            
            if (error) {
                groupEl.classList.remove('is-valid');
                groupEl.classList.add('is-invalid');
                errorEl.textContent = error;
                isFormValid = false;
            } else {
                groupEl.classList.remove('is-invalid');
                groupEl.classList.add('is-valid');
                errorEl.textContent = '';
            }
        });
        return isFormValid;
    }

    function clearFormValidationStyles() {
        fieldsToValidate.forEach(({ group }) => {
            const groupEl = document.getElementById(group);
            groupEl.classList.remove('is-valid', 'is-invalid');
        });
    }

    // --- 3. REST API operations ---

    // VIEW/SEARCH Operations
    async function fetchStudents(searchQuery = '') {
        showLoadingState();
        try {
            const url = searchQuery 
                ? `/api/students?search=${encodeURIComponent(searchQuery)}` 
                : '/api/students';
                
            const response = await fetch(url);
            const data = await response.json();
            
            if (data.success) {
                students = data.students;
                updateStats();
                renderStudentsTable();
                updateDbIndicator(data.db_mode);
            } else {
                showToast('API Error', data.message || 'Failed to fetch student list.', 'error');
            }
        } catch (error) {
            console.error('Fetch Error:', error);
            showToast('Connection Error', 'Could not establish connection to the backend server.', 'error');
        }
    }

    // ADD / UPDATE Form Submission
    studentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        // Run full client-side validations
        if (!validateFullForm()) {
            showToast('Validation Failed', 'Please review the highlighted fields in red before submitting.', 'warning');
            return;
        }

        const studentData = {
            name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            mobile: mobileInput.value.trim(),
            course: courseSelect.value
        };

        const currentId = studentIdInput.value;

        try {
            let response, data;
            
            if (isUpdating && currentId) {
                // UPDATE Operation (PUT)
                btnSubmit.disabled = true;
                submitText.textContent = "Updating...";
                
                response = await fetch(`/api/students/${currentId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(studentData)
                });
                
                data = await response.json();
                
                if (data.success) {
                    showToast('Student Updated', `${studentData.name} has been successfully updated.`, 'success');
                    resetFormState();
                    fetchStudents(searchInput.value.trim());
                } else {
                    handleBackendValidationErrors(data);
                }
            } else {
                // ADD Operation (POST)
                btnSubmit.disabled = true;
                submitText.textContent = "Registering...";
                
                response = await fetch('/api/students', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(studentData)
                });
                
                data = await response.json();
                
                if (data.success) {
                    showToast('Student Registered', `${studentData.name} has been added to the directory.`, 'success');
                    resetFormState();
                    fetchStudents();
                } else {
                    handleBackendValidationErrors(data);
                }
            }
        } catch (error) {
            console.error('Submit Error:', error);
            showToast('Network Error', 'An unexpected error occurred while communicating with the server.', 'error');
        } finally {
            btnSubmit.disabled = false;
            submitText.textContent = isUpdating ? "Update Profile" : "Register Student";
        }
    });

    // Handle validations sent back by Flask server
    function handleBackendValidationErrors(data) {
        if (data.errors) {
            // Apply errors visual styles
            Object.keys(data.errors).forEach(key => {
                const errorMsg = data.errors[key];
                const inputEl = document.getElementById(`student-${key}`);
                const groupEl = document.getElementById(`group-${key}`);
                const errorEl = document.getElementById(`error-${key}`);
                
                if (groupEl && errorEl) {
                    groupEl.classList.remove('is-valid');
                    groupEl.classList.add('is-invalid');
                    errorEl.textContent = errorMsg;
                }
            });
            showToast('Submission Rejected', 'Server validations failed. Check the form for details.', 'error');
        } else {
            showToast('Operation Failed', data.message || 'The server rejected the operation.', 'error');
        }
    }

    // Populate form in EDIT mode
    window.startEditStudent = function(id) {
        const student = students.find(s => s.id === id);
        if (!student) return;

        isUpdating = true;
        
        // Update Form Headers
        formTitle.textContent = "Update Student Profile";
        formSubtitle.textContent = `Modifying registration record for #${id}`;
        formIcon.className = "fa-solid fa-user-pen";
        submitText.textContent = "Update Profile";
        
        // Show Cancel button
        btnCancel.classList.remove('hidden');

        // Prepopulate inputs
        studentIdInput.value = student.id;
        nameInput.value = student.name;
        emailInput.value = student.email;
        mobileInput.value = student.mobile;
        courseSelect.value = student.course;

        // Clear previous visual validations and set current as valid
        clearFormValidationStyles();
        fieldsToValidate.forEach(({ group }) => {
            document.getElementById(group).classList.add('is-valid');
        });

        // Scroll to form on mobile
        window.scrollTo({
            top: studentForm.getBoundingClientRect().top + window.scrollY - 100,
            behavior: 'smooth'
        });

        showToast('Editing Record', `Loaded details for student: ${student.name}`, 'warning');
    };

    // Resets updating state back to registering state
    btnCancel.addEventListener('click', () => {
        resetFormState();
        showToast('Edit Cancelled', 'Returned to registration mode.', 'secondary');
    });

    function resetFormState() {
        isUpdating = false;
        studentForm.reset();
        studentIdInput.value = "";
        
        // Restore Form Headers
        formTitle.textContent = "Register Student";
        formSubtitle.textContent = "Add a new student profile to the directory";
        formIcon.className = "fa-solid fa-user-plus";
        submitText.textContent = "Register Student";
        
        // Hide cancel button
        btnCancel.classList.add('hidden');
        
        // Clear all success/error indicator styles
        clearFormValidationStyles();
    }

    // DELETE Action flow
    window.triggerDeleteStudent = function(id, name) {
        studentIdToDelete = id;
        deleteStudentName.textContent = name;
        confirmModal.classList.remove('hidden');
    };

    modalCancelBtn.addEventListener('click', () => {
        confirmModal.classList.add('hidden');
        studentIdToDelete = null;
    });

    modalDeleteBtn.addEventListener('click', async () => {
        if (!studentIdToDelete) return;

        confirmModal.classList.add('hidden');
        const studentName = deleteStudentName.textContent;

        try {
            const response = await fetch(`/api/students/${studentIdToDelete}`, {
                method: 'DELETE'
            });
            const data = await response.json();

            if (data.success) {
                showToast('Record Deleted', `Successfully deleted ${studentName}'s profile.`, 'success');
                fetchStudents(searchInput.value.trim());
            } else {
                showToast('Deletion Failed', data.message || 'Could not complete deletion.', 'error');
            }
        } catch (error) {
            console.error('Delete Error:', error);
            showToast('Network Error', 'An error occurred during server deletion request.', 'error');
        } finally {
            studentIdToDelete = null;
        }
    });

    // --- 4. Render Table and UI Components ---
    
    function renderStudentsTable() {
        studentsList.innerHTML = '';

        if (students.length === 0) {
            emptyState.classList.remove('hidden');
            document.getElementById('students-table').style.display = 'none';
            
            // Adjust message if empty because of active search
            const query = searchInput.value.trim();
            document.getElementById('empty-state-msg').textContent = query
                ? `No student records matched your search query: "${query}".`
                : "The directory is empty. Register a student using the form on the left.";
            return;
        }

        emptyState.classList.add('hidden');
        document.getElementById('students-table').style.display = 'table';

        students.forEach(student => {
            const tr = document.createElement('tr');
            tr.style.animation = 'fadeInUp 0.35s ease forwards';
            
            // Generate Avatar Initials
            const initials = student.name.split(' ').map(n => n[0]).slice(0, 2).join('');

            tr.innerHTML = `
                <td data-label="ID">
                    <span style="font-weight:700; color:var(--text-muted)">#${student.id}</span>
                </td>
                <td data-label="Student Details">
                    <div class="student-cell">
                        <div class="student-avatar">${initials}</div>
                        <div class="student-info">
                            <span class="student-name-text">${escapeHTML(student.name)}</span>
                            <span class="student-email-text">${escapeHTML(student.email)}</span>
                        </div>
                    </div>
                </td>
                <td data-label="Mobile">
                    <span style="font-weight: 500;">${escapeHTML(student.mobile)}</span>
                </td>
                <td data-label="Course Enrolled">
                    <span class="course-badge">${escapeHTML(student.course)}</span>
                </td>
                <td data-label="Actions" class="actions-cell">
                    <div class="action-buttons">
                        <button onclick="startEditStudent(${student.id})" class="action-btn edit-btn" title="Edit Student Profile">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button onclick="triggerDeleteStudent(${student.id}, '${escapeHTML(student.name).replace(/'/g, "\\'")}')" class="action-btn delete-btn" title="Delete Student Profile">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </td>
            `;
            studentsList.appendChild(tr);
        });
    }

    function showLoadingState() {
        document.getElementById('students-table').style.display = 'table';
        emptyState.classList.add('hidden');
        studentsList.innerHTML = `
            <tr class="table-loading">
                <td colspan="5">
                    <div class="spinner-container">
                        <div class="spinner"></div>
                        <p>Fetching student records...</p>
                    </div>
                </td>
            </tr>
        `;
    }

    // --- 5. Interactive Toast Notifications ---
    function showToast(title, message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        let typeIcon = 'fa-circle-check';
        if (type === 'error') typeIcon = 'fa-circle-xmark';
        if (type === 'warning') typeIcon = 'fa-circle-exclamation';
        if (type === 'secondary') typeIcon = 'fa-circle-info';

        toast.innerHTML = `
            <i class="fa-solid ${typeIcon}"></i>
            <div class="toast-content">
                <h4>${title}</h4>
                <p>${message}</p>
            </div>
            <button class="toast-close"><i class="fa-solid fa-xmark"></i></button>
        `;

        toastContainer.appendChild(toast);

        // Auto remove toast
        const autoRemoveId = setTimeout(() => {
            removeToast(toast);
        }, 4000);

        // Close button listener
        toast.querySelector('.toast-close').addEventListener('click', () => {
            clearTimeout(autoRemoveId);
            removeToast(toast);
        });
    }

    function removeToast(toast) {
        toast.classList.add('fadeOut');
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }

    // --- 6. Helper Functions ---
    
    // Stats computations
    function updateStats() {
        statTotalCount.textContent = students.length;
        
        const courses = new Set(students.map(s => s.course));
        statCoursesCount.textContent = courses.size;
    }

    // DB Mode Status updates
    function updateDbIndicator(mode) {
        if (mode === 'mysql') {
            dbIndicator.className = 'db-indicator mysql-mode';
            dbModeText.textContent = 'MySQL Active';
            dbIndicator.setAttribute('title', 'Connected to production-ready MySQL connection pooler.');
        } else {
            dbIndicator.className = 'db-indicator sqlite-mode';
            dbModeText.textContent = 'SQLite Active (Fallback)';
            dbIndicator.setAttribute('title', 'MySQL server offline or unconfigured. Working on standalone local database.');
        }
    }

    // Live search event handling with custom debouncer
    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        const value = e.target.value.trim();
        
        // Show/hide clear button
        if (value) {
            clearSearchBtn.classList.remove('hidden');
        } else {
            clearSearchBtn.classList.add('hidden');
        }

        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            fetchStudents(value);
        }, 300); // 300ms debounce
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        clearSearchBtn.classList.add('hidden');
        fetchStudents();
    });

    // Escape script injections
    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    }

    // Initial load
    fetchStudents();
});
