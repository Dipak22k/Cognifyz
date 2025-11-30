document.addEventListener('DOMContentLoaded', () => {
    const userTableBody = document.querySelector('#userTable tbody');
    const addUserForm = document.getElementById('addUserForm');
    const editUserForm = document.getElementById('editUserForm'); 
    const editModal = new bootstrap.Modal(document.getElementById('editModal')); // Bootstrap Modal instance

   
    async function fetchUsers() {
        // ... (READ logic remains the same) ...
        try {
            const response = await fetch('/api/users');
            if (!response.ok) throw new Error('Network response was not ok');
            const users = await response.json();
            renderUsers(users);
        } catch (error) {
            console.error('Error fetching users:', error);
            userTableBody.innerHTML = `<tr><td colspan="4" class="text-danger">Failed to load data.</td></tr>`;
        }
    }

    function renderUsers(users) {
        userTableBody.innerHTML = '';
        users.forEach(user => {
            const row = userTableBody.insertRow();
            row.insertCell().textContent = user.id;
            row.insertCell().textContent = user.name;
            row.insertCell().textContent = user.email;

            const actionsCell = row.insertCell();
            
            // NEW: Edit Button
            const editBtn = document.createElement('button');
            editBtn.textContent = 'Edit';
            editBtn.className = 'btn btn-warning btn-sm me-2';
            editBtn.onclick = () => showEditModal(user); // Calls function to populate modal
            actionsCell.appendChild(editBtn);

            // Existing Delete Button
            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = 'Delete';
            deleteBtn.className = 'btn btn-danger btn-sm';
            deleteBtn.onclick = () => deleteUser(user.id);
            actionsCell.appendChild(deleteBtn);
        });
    }

    // --- C: CREATE Operation: POST Data (Logic remains the same) ---
    addUserForm.addEventListener('submit', async (e) => {
  
        e.preventDefault();
        const name = document.getElementById('nameInput').value;
        const email = document.getElementById('emailInput').value;

        try {
            const response = await fetch('/api/users', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email }),
            });

            if (response.status === 201) {
                document.getElementById('nameInput').value = '';
                document.getElementById('emailInput').value = '';
                fetchUsers(); 
            } else {
                const errorData = await response.json();
                alert('Creation failed: ' + errorData.error);
            }
        } catch (error) {
            console.error('Error adding user:', error);
        }
    });

    // --- U: UPDATE Operation: PUT Data ---
    function showEditModal(user) {
        document.getElementById('editUserId').value = user.id;
        document.getElementById('editName').value = user.name;
        document.getElementById('editEmail').value = user.email;
        editModal.show();
    }

    editUserForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('editUserId').value;
        const name = document.getElementById('editName').value;
        const email = document.getElementById('editEmail').value;

        try {
            const response = await fetch(`/api/users/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email }),
            });

            if (response.ok) {
                editModal.hide();
                fetchUsers(); // Refresh the table
            } else if (response.status === 404) {
                alert('Update failed: User not found.');
            } else {
                const errorData = await response.json();
                alert('Update failed: ' + errorData.error);
            }
        } catch (error) {
            console.error('Error updating user:', error);
        }
    });

    // --- D: DELETE Operation: DELETE Request (Logic remains the same) ---
    async function deleteUser(id) {
        if (!confirm('Are you sure you want to delete user ' + id + '?')) return;
     
        try {
            const response = await fetch(`/api/users/${id}`, {
                method: 'DELETE',
            });

            if (response.status === 204) {
                fetchUsers(); 
            } else if (response.status === 404) {
                alert('Deletion failed: User not found.');
            }
        } catch (error) {
            console.error('Error deleting user:', error);
        }
    }

    fetchUsers();
});