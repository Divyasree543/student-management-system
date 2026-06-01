document.addEventListener('DOMContentLoaded', () => {
    let students = [];
    let isUpdating = false;
    let studentIdToDelete = null;

    const themeToggleBtn = document.getElementById('theme-toggle');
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
    const searchInput = document.getElementById('search-input');
    const clearSearchBtn = document.getElementById('clear-search');
    const studentsList = document.getElementById('students-list');
    const emptyState = document.getElementById('empty-state');
    const statTotalCount = document.getElementById('stat-total-count');
    const statCoursesCount = document.getElementById('stat-courses-count');
    const dbIndicator = document.getElementById('db-indicator');
    const dbModeText = document.getElementById('db-mode-text');
    const confirmModal = document.getElementById('confirm-modal');
    const modalCancelBtn = document.getElementById('modal-cancel-btn');
    const modalDeleteBtn = document.getElementById('modal-delete-btn');
    const deleteStudentName = document.getElementById('delete-student-name');
    const toastContainer = document.getElementById('toast-container');

    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);

    themeToggleBtn.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme);
        showToast('Theme Changed', `Switched to ${newTheme} mode!`, 'success');
    });

    function updateThemeIcon(theme) {
        const icon = themeToggleBtn.querySelector('i');
        icon.className = theme === 'dark' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
        themeToggleBtn.style.color = theme === 'dark' ? '#eab308' : '';
    }

    const validators = {
        name: (val) => {
            const trimmed = val.trim();
            if (!trimmed) return "Name is required.";
            if (trimmed.length < 2) return "Must be at least 2 letters.";
            if (!/^[a-zA-Z\s]+$/.test(trimmed)) return "Name must be only alphabets.";
            return null;
        },
        email: (val) => {
            const trimmed = val.trim();
            if (!trimmed) return "Email is required.";
            if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(trimmed)) return "Invalid email address.";
            return null;
        },
        mobile: (val) => {
            const trimmed = val.trim();
            if (!trimmed) return "Mobile is required.";
            if (!/^\+?[0-9]{10,15}$/.test(trimmed)) return "Must be 10-15 digits.";
            return null;
        },
        course: (val) => {
            if (!val || val === "") return "Select a course.";
            return null;
        }
    };

    const fieldsToValidate = [
        { input: nameInput, key: 'name', group: 'group-name', errorLbl: 'error-name' },
        { input: emailInput, key: 'email', group: 'group-email', errorLbl: 'error-email' },
        { input: mobileInput, key: 'mobile', group: 'group-mobile', errorLbl: 'error-mobile' },
        { input: courseSelect, key: 'course', group: 'group-course', errorLbl: 'error-course' }
    ];

    fieldsToValidate.forEach(({ input, key, group, errorLbl }) => {
        const handler = () => {
            const error = validators[key](input.value);
            const groupEl = document.getElementById(group);
            const errorEl = document.getElementById(errorLbl);
            if (error) {
                groupEl.classList.remove('is-valid');
                groupEl.classList.add('is-invalid');
                errorEl.textContent = error;
            } else {
                groupEl.classList.remove('is-invalid');
                groupEl.classList.add('is-valid');
                errorEl.textContent = '';
            }
        };
        input.addEventListener('input', handler);
        input.addEventListener('blur', handler);
        if (input.tagName === 'SELECT') input.addEventListener('change', handler);
    });

    function validateFullForm() {
        let isFormValid = true;
        fieldsToValidate.forEach(({ input, key, group, errorLbl }) => {
            const error = validators[key](input.value);
            const groupEl = document.getElementById(group);
            const errorEl = document.getElementById(errorLbl);
            if (error) {
                groupEl.classList.add('is-invalid');
                errorEl.textContent = error;
                isFormValid = false;
            } else {
                groupEl.classList.remove('is-invalid');
            }
        });
        return isFormValid;
    }

    async function fetchStudents(searchQuery = '') {
        showLoadingState();
        try {
            const url = searchQuery ? `/api/students?search=${encodeURIComponent(searchQuery)}` : '/api/students';
            const response = await fetch(url);
            const data = await response.json();
            if (data.success) {
                students = data.students;
                updateStats();
                renderStudentsTable();
                updateDbIndicator(data.db_mode);
            }
        } catch (error) {
            showToast('Connection Error', 'Could not reach Flask API.', 'error');
        }
    }

    studentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!validateFullForm()) {
            showToast('Check Fields', 'Fill in all fields correctly.', 'warning');
            return;
        }

        const payload = {
            name: nameInput.value.trim(),
            email: emailInput.value.trim(),
            mobile: mobileInput.value.trim(),
            course: courseSelect.value
        };

        const currentId = studentIdInput.value;

        try {
            let response, data;
            if (isUpdating && currentId) {
                btnSubmit.disabled = true;
                submitText.textContent = "Updating...";
                response = await fetch(`/api/students/${currentId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                data = await response.json();
                if (data.success) {
                    showToast('Updated!', 'Student file updated successfully.', 'success');
                    resetFormState();
                    fetchStudents(searchInput.value.trim());
                } else {
                    handleBackendValidationErrors(data);
                }
            } else {
                btnSubmit.disabled = true;
                submitText.textContent = "Registering...";
                response = await fetch('/api/students', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                data = await response.json();
                if (data.success) {
                    showToast('Registered!', 'Student file created successfully.', 'success');
                    resetFormState();
                    fetchStudents();
                } else {
                    handleBackendValidationErrors(data);
                }
            }
        } catch (error) {
            showToast('Network Error', 'Failed to communicate with Flask.', 'error');
        } finally {
            btnSubmit.disabled = false;
            submitText.textContent = isUpdating ? "Update Profile" : "Register Student";
        }
    });

    function handleBackendValidationErrors(data) {
        if (data.errors) {
            Object.keys(data.errors).forEach(key => {
                const groupEl = document.getElementById(`group-${key}`);
                const errorEl = document.getElementById(`error-${key}`);
                if (groupEl && errorEl) {
                    groupEl.classList.add('is-invalid');
                    errorEl.textContent = data.errors[key];
                }
            });
        } else {
            showToast('Rejected', data.message || 'Operation failed.', 'error');
        }
    }

    window.startEditStudent = function(id) {
        const student = students.find(s => s.id === id);
        if (!student) return;
        isUpdating = true;
        formTitle.textContent = "Update Student Profile";
        formSubtitle.textContent = `Modifying registration record for #${id}`;
        formIcon.className = "fa-solid fa-user-pen";
        submitText.textContent = "Update Profile";
        btnCancel.classList.remove('hidden');

        studentIdInput.value = student.id;
        nameInput.value = student.name;
        emailInput.value = student.email;
        mobileInput.value = student.mobile;
        courseSelect.value = student.course;

        fieldsToValidate.forEach(({ group }) => {
            document.getElementById(group).classList.remove('is-invalid');
            document.getElementById(group).classList.add('is-valid');
        });
    };

    btnCancel.addEventListener('click', resetFormState);

    function resetFormState() {
        isUpdating = false;
        studentForm.reset();
        studentIdInput.value = "";
        formTitle.textContent = "Register Student";
        formSubtitle.textContent = "Add a new student profile to the directory";
        formIcon.className = "fa-solid fa-user-plus";
        submitText.textContent = "Register Student";
        btnCancel.classList.add('hidden');
        fieldsToValidate.forEach(({ group }) => {
            document.getElementById(group).classList.remove('is-valid', 'is-invalid');
        });
    }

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
        try {
            const response = await fetch(`/api/students/${studentIdToDelete}`, { method: 'DELETE' });
            const data = await response.json();
            if (data.success) {
                showToast('Deleted', 'Student has been removed.', 'success');
                fetchStudents(searchInput.value.trim());
            }
        } catch (error) {
            showToast('Delete Error', 'Failed to execute deletion.', 'error');
        } finally {
            studentIdToDelete = null;
        }
    });

    function renderStudentsTable() {
        studentsList.innerHTML = '';
        if (students.length === 0) {
            emptyState.classList.remove('hidden');
            document.getElementById('students-table').style.display = 'none';
            return;
        }
        emptyState.classList.add('hidden');
        document.getElementById('students-table').style.display = 'table';

        students.forEach(student => {
            const tr = document.createElement('tr');
            const initials = student.name.split(' ').map(n => n[0]).slice(0, 2).join('');
            tr.innerHTML = `
                <td data-label="ID"><span style="font-weight:700; color:var(--text-muted)">#${student.id}</span></td>
                <td data-label="Student Details">
                    <div class="student-cell">
                        <div class="student-avatar">${initials}</div>
                        <div class="student-info">
                            <span class="student-name-text">${escapeHTML(student.name)}</span>
                            <span class="student-email-text">${escapeHTML(student.email)}</span>
                        </div>
                    </div>
                </td>
                <td data-label="Mobile"><span style="font-weight:500;">${escapeHTML(student.mobile)}</span></td>
                <td data-label="Course Enrolled"><span class="course-badge">${escapeHTML(student.course)}</span></td>
                <td data-label="Actions" class="actions-cell">
                    <div class="action-buttons">
                        <button onclick="startEditStudent(${student.id})" class="action-btn edit-btn" title="Edit"><i class="fa-solid fa-pen-to-square"></i></button>
                        <button onclick="triggerDeleteStudent(${student.id}, '${escapeHTML(student.name).replace(/'/g, "\\'")}')" class="action-btn delete-btn" title="Delete"><i class="fa-solid fa-trash-can"></i></button>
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

    function showToast(title, message, type = 'success') {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        let icon = 'fa-circle-check';
        if (type === 'error') icon = 'fa-circle-xmark';
        if (type === 'warning') icon = 'fa-circle-exclamation';

        toast.innerHTML = `
            <i class="fa-solid ${icon}"></i>
            <div class="toast-content">
                <h4>${title}</h4>
                <p>${message}</p>
            </div>
            <button class="toast-close"><i class="fa-solid fa-xmark"></i></button>
        `;
        toastContainer.appendChild(toast);
        const auto = setTimeout(() => removeToast(toast), 4000);
        toast.querySelector('.toast-close').addEventListener('click', () => {
            clearTimeout(auto);
            removeToast(toast);
        });
    }

    function removeToast(toast) {
        toast.classList.add('fadeOut');
        toast.addEventListener('animationend', () => toast.remove());
    }

    function updateStats() {
        statTotalCount.textContent = students.length;
        const courses = new Set(students.map(s => s.course));
        statCoursesCount.textContent = courses.size;
    }

    function updateDbIndicator(mode) {
        if (mode === 'mysql') {
            dbIndicator.className = 'db-indicator mysql-mode';
            dbModeText.textContent = 'MySQL Active';
        } else {
            dbIndicator.className = 'db-indicator sqlite-mode';
            dbModeText.textContent = 'SQLite Active';
        }
    }

    let searchTimeout;
    searchInput.addEventListener('input', (e) => {
        const value = e.target.value.trim();
        if (value) clearSearchBtn.classList.remove('hidden');
        else clearSearchBtn.classList.add('hidden');
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => fetchStudents(value), 300);
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        clearSearchBtn.classList.add('hidden');
        fetchStudents();
    });

    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g, t => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[t] || t));
    }

    fetchStudents();
});
