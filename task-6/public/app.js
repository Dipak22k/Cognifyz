document.addEventListener('DOMContentLoaded', () => {
    const itemTableBody = document.querySelector('#itemTable tbody');
    const addItemForm = document.getElementById('addItemForm');

    // --- R: READ Operation: Fetch Items ---
    async function fetchItems() {
        try {
            const response = await fetch('/api/items');
            
            if (response.status === 401) return; 

            if (!response.ok) throw new Error('Failed to fetch data.');
            
            const items = await response.json();
            renderItems(items);
        } catch (error) {
            console.error('Error fetching items:', error);
            itemTableBody.innerHTML = `<tr><td colspan="4" class="text-danger">Failed to load secured data. Log in required.</td></tr>`;
        }
    }

    function renderItems(items) {
        itemTableBody.innerHTML = '';
        items.forEach(item => {
            const row = itemTableBody.insertRow();
            row.insertCell().textContent = item._id.substring(0, 6) + '...'; 
            row.insertCell().textContent = item.name;
            row.insertCell().textContent = item.email;

            const actionsCell = row.insertCell();
            
            // Delete Button
            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = 'Delete';
            deleteBtn.className = 'btn btn-danger btn-sm';
            deleteBtn.onclick = () => deleteItem(item._id); 
            actionsCell.appendChild(deleteBtn);
        });
    }

    // --- C: CREATE Operation: POST Item ---
    addItemForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const name = document.getElementById('itemNameInput').value;
        const email = document.getElementById('itemEmailInput').value;

        try {
            const response = await fetch('/api/items', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email }),
            });

            if (response.status === 201) {
                document.getElementById('itemNameInput').value = '';
                document.getElementById('itemEmailInput').value = '';
                fetchItems(); 
            } else {
                alert('Creation failed. Check if you are logged in.');
            }
        } catch (error) {
            console.error('Error adding item:', error);
        }
    });

    // --- D: DELETE Operation: DELETE Request ---
    async function deleteItem(id) {
        if (!confirm('Are you sure you want to delete this item?')) return;

        try {
            const response = await fetch(`/api/items/${id}`, {
                method: 'DELETE',
            });

            if (response.status === 204) {
                fetchItems(); 
            } else if (response.status === 404) {
                alert('Deletion failed: Item not found or unauthorized.');
            }
        } catch (error) {
            console.error('Error deleting item:', error);
        }
    }

    // Initialize
    fetchItems();
});