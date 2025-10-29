// ==========================
// FORM SCRIPT FOR ADD / EDIT / VIEW
// ==========================

// Get query parameters from URL
const urlParams = new URLSearchParams(window.location.search);
const action = urlParams.get("action");
const stationId = urlParams.get("id");

const formTitle = document.getElementById("form-title");
const form = document.getElementById("stationForm");
const saveBtn = document.getElementById("saveBtn");

// Set form title dynamically
if (action === "edit") {
    formTitle.textContent = "Edit Station";
} else if (action === "view") {
    formTitle.textContent = "View Station";
    saveBtn.style.display = "none"; // Hide save for view mode
} else {
    formTitle.textContent = "Add New Station";
}

// ==========================
// FETCH EXISTING DATA FOR EDIT/VIEW
// ==========================
document.addEventListener("DOMContentLoaded", async() => {
    if (action === "edit" || action === "view") {
        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`http://localhost:3000/stations/${stationId}`, {
                headers: { "Authorization": `Bearer ${token}` }
            });

            if (!res.ok) throw new Error("Failed to fetch station data");

            const station = await res.json();
            fillForm(station);

            if (action === "view") disableFormFields();

        } catch (err) {
            console.error("Error loading station:", err);
            alert("Could not load station data.");
        }
    }
});

// Fill form fields with station data
function fillForm(station) {
    for (const key in station) {
        const el = document.getElementById(key);
        if (el) {
            if (el.type === "date" && station[key]) {
                el.value = station[key].split("T")[0];
            } else {
                el.value = station[key];
            }
        }
    }
}

// Disable fields for view-only mode
function disableFormFields() {
    Array.from(document.querySelectorAll("#stationForm input, #stationForm textarea"))
        .forEach(el => el.disabled = true);
}

// ==========================
// SUBMIT FORM (ADD or UPDATE)
// ==========================
form.addEventListener("submit", async(e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");

    // Collect form data
    const formData = {};
    form.querySelectorAll("input, textarea").forEach(input => {
        formData[input.id] = input.value;
    });

    try {
        let res;
        if (action === "edit") {
            // Update existing station
            res = await fetch(`http://localhost:3000/stations/${stationId}`, {
                method: "PUT",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(formData)
            });
        } else {
            // Add new station
            res = await fetch("http://localhost:3000/stations", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(formData)
            });
        }

        if (res.ok) {
            alert("Station saved successfully!");
            window.location.href = "dashboard.html";
        } else {
            const data = await res.json();
            alert("Failed to save: " + data.error);
        }

    } catch (err) {
        console.error("Error saving station:", err);
        alert("Error saving station.");
    }
});