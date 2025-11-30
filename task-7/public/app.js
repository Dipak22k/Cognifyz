document.addEventListener('DOMContentLoaded', () => {
    const itemTableBody = document.querySelector('#itemTable tbody');
    const addItemForm = document.getElementById('addItemForm');
    const weatherForm = document.getElementById('weatherForm'); 
    const weatherResult = document.getElementById('weatherResult'); 
    async function fetchItems() {
        // ... (Existing fetchItems logic remains the same) ...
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
            
            const deleteBtn = document.createElement('button');
            deleteBtn.textContent = 'Delete';
            deleteBtn.className = 'btn btn-danger btn-sm';
            deleteBtn.onclick = () => deleteItem(item._id); 
            actionsCell.appendChild(deleteBtn);
        });
    }

    // --- C: CREATE Operation: POST Item (Task 6) ---
    addItemForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        // ... (Existing POST logic remains the same) ...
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

    // --- D: DELETE Operation: DELETE Request (Task 6) ---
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

    // --- External API Call
    weatherForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const city = document.getElementById('cityInput').value.trim();
        
        weatherResult.innerHTML = `<p class="text-muted">Fetching weather for ${city}...</p>`;

        try {
         
            const response = await fetch(`/api/weather?city=${city}`);
            const data = await response.json();

            if (!response.ok) {
              
                weatherResult.innerHTML = `<p class="text-danger">Error: ${data.error || 'Unknown error'}</p>`;
                return;
            }

            // Display successful data
            weatherResult.innerHTML = `
                <h4 class="text-success">${data.city}</h4>
                <p><strong>Temperature:</strong> ${data.temperature}°C</p>
                <p><strong>Conditions:</strong> ${data.description}</p>
                <p><strong>Humidity:</strong> ${data.humidity}%</p>
            `;

        } catch (error) {
            console.error('Client-side error in weather fetch:', error);
            weatherResult.innerHTML = `<p class="text-danger">A network error occurred. Check server logs.</p>`;
        }
    });

    // Initialize
    fetchItems();
});