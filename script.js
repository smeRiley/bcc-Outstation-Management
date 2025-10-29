// ==========================
// DASHBOARD SCRIPT (FINAL FIXED)
// ==========================

// Globals
let allStations = [];
let currentPage = 1;
const stationsPerPage = 8;

// ==========================
// INITIALIZE DASHBOARD
// ==========================
document.addEventListener('DOMContentLoaded', async() => {
    const token = localStorage.getItem('token');
    if (!token) {
        alert("You must log in first!");
        window.location.href = 'index.html';
        return;
    }

    try {
        await fetchStations(token);
        renderStations();
        setupPagination();
    } catch (err) {
        console.error('Error initializing dashboard:', err);
        alert('Could not load stations. Please try again later.');
    }
});

// ==========================
// FETCH STATIONS FROM BACKEND
// ==========================
async function fetchStations(token) {
    const res = await fetch('http://localhost:3000/stations', {
        headers: {
            'Authorization': `Bearer ${token}`
        }
    });

    if (!res.ok) {
        throw new Error('Failed to fetch stations');
    }

    allStations = await res.json();

    // ✅ Log to verify data structure
    console.log("Fetched stations:", allStations);
}

// ==========================
// RENDER STATIONS AS CARDS
// ==========================
function renderStations() {
    const stationsList = document.getElementById('stations-list');
    stationsList.innerHTML = '';

    const start = (currentPage - 1) * stationsPerPage;
    const end = start + stationsPerPage;
    const paginatedStations = allStations.slice(start, end);

    if (paginatedStations.length === 0) {
        stationsList.innerHTML = '<p>No stations found.</p>';
        return;
    }

    paginatedStations.forEach(station => {
        // ✅ Adjust naming depending on DB columns
        const name = station.stationName || station.station_name || "Unnamed Station";
        const location = station.location || "Unknown";
        const manager = station.manager || "N/A";
        const expiry = station.Date_Expire || station.date_expire || "N/A";

        const card = document.createElement('div');
        card.className = 'station-card';
        card.innerHTML = `
            <h3>${name}</h3>
            <p><strong>Location:</strong> ${location}</p>
            <p><strong>Manager:</strong> ${manager}</p>
            <p><strong>Lease Expiry:</strong> ${expiry}</p>
            <div class="card-actions">
                <button onclick="viewStation(${station.id})">View</button>
                <button onclick="editStation(${station.id})">Edit</button>
                <button onclick="deleteStation(${station.id})" class="delete-btn">Delete</button>
            </div>
        `;
        stationsList.appendChild(card);
    });
}

// ==========================
// SEARCH FILTER
// ==========================
function filterStations() {
    const searchValue = document.getElementById('searchInput').value.toLowerCase();
    const filtered = allStations.filter(st =>
        (st.stationName || st.station_name || "").toLowerCase().includes(searchValue) ||
        (st.location || "").toLowerCase().includes(searchValue)
    );

    const stationsList = document.getElementById('stations-list');
    stationsList.innerHTML = '';

    if (filtered.length === 0) {
        stationsList.innerHTML = '<p>No stations match your search.</p>';
        return;
    }

    filtered.forEach(station => {
        const name = station.stationName || station.station_name || "Unnamed Station";
        const location = station.location || "Unknown";
        const manager = station.manager || "N/A";
        const expiry = station.Date_Expire || station.date_expire || "N/A";

        const card = document.createElement('div');
        card.className = 'station-card';
        card.innerHTML = `
            <h3>${name}</h3>
            <p><strong>Location:</strong> ${location}</p>
            <p><strong>Manager:</strong> ${manager}</p>
            <p><strong>Lease Expiry:</strong> ${expiry}</p>
            <div class="card-actions">
                <button onclick="viewStation(${station.id})">View</button>
                <button onclick="editStation(${station.id})">Edit</button>
                <button onclick="deleteStation(${station.id})" class="delete-btn">Delete</button>
            </div>
        `;
        stationsList.appendChild(card);
    });
}

// ==========================
// PAGINATION
// ==========================
function setupPagination() {
    const totalPages = Math.ceil(allStations.length / stationsPerPage);
    const pageInfo = document.getElementById('page-info');
    pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
}

function nextPage() {
    const totalPages = Math.ceil(allStations.length / stationsPerPage);
    if (currentPage < totalPages) {
        currentPage++;
        renderStations();
        setupPagination();
    }
}

function prevPage() {
    if (currentPage > 1) {
        currentPage--;
        renderStations();
        setupPagination();
    }
}

// ==========================
// BUTTON ACTIONS
// ==========================
function viewStation(id) {
    window.location.href = `form.html?action=view&id=${id}`;
}

function editStation(id) {
    window.location.href = `form.html?action=edit&id=${id}`;
}

async function deleteStation(id) {
    const confirmDelete = confirm("Are you sure you want to delete this station?");
    if (!confirmDelete) return;

    const token = localStorage.getItem('token');
    const res = await fetch(`http://localhost:3000/stations/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
    });

    if (res.ok) {
        alert('Station deleted successfully!');
        await fetchStations(token);
        renderStations();
    } else {
        alert('Failed to delete station.');
    }
}

// ==============================
// EXPIRING SOON MODAL (drop into js/script.js)
// ==============================
(function() {
        const modal = document.getElementById('expiringModal');
        const listDiv = document.getElementById('expiringList');
        const expiringSection = document.getElementById('expiring-section');

        async function showExpiringSoon() {
            if (expiringSection) expiringSection.style.display = 'none';
            if (!listDiv) return console.error('Missing #expiringList element');
            listDiv.innerHTML = '<p>Loading...</p>';

            const token = localStorage.getItem('token');
            const headers = token ? { Authorization: 'Bearer ' + token } : {};

            try {
                // Primary: /stations/expiring (your server has this), fallback to /api/stations/expiring
                let res = await fetch('/stations/expiring', { headers });
                if (res.status === 401) {
                    alert('Session expired — please log in again.');
                    localStorage.removeItem('token');
                    window.location.href = 'index.html';
                    return;
                }
                if (!res.ok) {
                    res = await fetch('/api/stations/expiring', { headers });
                }
                if (!res.ok) throw new Error('Failed to fetch expiring stations. Status: ' + res.status);

                const stations = await res.json();

                if (!Array.isArray(stations) || stations.length === 0) {
                    listDiv.innerHTML = '<p>No stations expiring within the next 60 days.</p>';
                } else {
                    // build table
                    listDiv.innerHTML = `
            <table class="expiring-table">
              <thead>
                <tr><th>Station</th><th>Suburb</th><th>Manager</th><th>Expiry</th><th>Action</th></tr>
              </thead>
              <tbody>
                ${stations.map(s => `
                  <tr>
                    <td>${s.stationName || s.station_name || '—'}</td>
                    <td>${s.Suburb || s.suburb || '—'}</td>
                    <td>${s.manager || '—'}</td>
                    <td>${s.Date_Expire ? new Date(s.Date_Expire).toLocaleDateString() : '—'}</td>
                    <td>
                      <button class="mail-btn" onclick="openMailToManager('${(s.managerEmail||'').replace(/'/g, "\\'")}', '${(s.stationName||'').replace(/'/g, "\\'")}', '${s.Date_Expire ? new Date(s.Date_Expire).toLocaleDateString() : ''}')">
                        📧 Email
                      </button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          `;
        }
  
        // show modal (use flex so your CSS centering works)
        if (modal) modal.style.display = 'flex';
      } catch (err) {
        console.error('Error loading expiring stations', err);
        listDiv.innerHTML = '<p>Error loading expiring stations. See console for details.</p>';
        if (modal) modal.style.display = 'flex';
      }
    }
  
    function closeExpiringModal() {
      if (modal) modal.style.display = 'none';
      if (expiringSection) expiringSection.style.display = 'none';
    }
  
    // wire existing button(s)
    const btn = document.getElementById('expiringBtn');
    if (btn) btn.addEventListener('click', showExpiringSoon);
  
    document.querySelectorAll('.expiring-btn').forEach(b => b.addEventListener('click', showExpiringSoon));
  
    // close when clicking outside the modal content
    window.addEventListener('click', (e) => {
      if (e.target === modal) closeExpiringModal();
    });
  
    // expose functions so HTML can call them (your close button uses onclick="closeExpiringModal()")
    window.showExpiringSoon = showExpiringSoon;
    window.closeExpiringModal = closeExpiringModal;
  })();