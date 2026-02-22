// ─── Firebase (optional — fully non-blocking) ───
let db = null;
let firestoreReady = false;

async function initFirebase() {
    try {
        const fbConfig = await import('./firebase-config.js');
        if (fbConfig && fbConfig.db) {
            db = fbConfig.db;
            firestoreReady = true;
            console.log("✅ Firebase connected.");
        }
    } catch (err) {
        console.warn("⚠️ Firebase not available — using OpenStreetMap for hospitals.");
    }
}
// Fire and forget — don't block the app
initFirebase();

// ─── Rule-based Illness Database ───
const diseaseDatabase = [
    {
        name: "Common Cold",
        symptoms: ["cough", "sneezing", "runny nose", "mild fever", "sore throat"],
        severity: "Mild",
        advice: "Rest, drink warm fluids, and take paracetamol if needed."
    },
    {
        name: "Malaria",
        symptoms: ["high fever", "chills", "sweating", "headache", "nausea", "muscle pain"],
        severity: "Serious",
        advice: "Visit a hospital immediately. Get a blood test for confirmation."
    },
    {
        name: "Dengue",
        symptoms: ["high fever", "joint pain", "rash", "headache", "eye pain", "fatigue"],
        severity: "Serious",
        advice: "Seek medical attention urgently. Stay hydrated and monitor platelet count."
    },
    {
        name: "Typhoid",
        symptoms: ["fever", "weakness", "stomach pain", "loss of appetite", "headache"],
        severity: "Moderate",
        advice: "Consult a doctor for a Widal test. Avoid street food and drink boiled water."
    },
    {
        name: "Gastroenteritis",
        symptoms: ["diarrhea", "vomiting", "stomach pain", "nausea", "fever", "cramps"],
        severity: "Moderate",
        advice: "Take ORS solution, eat light food, and visit a doctor if symptoms persist."
    }
];

// ─── DOM Ready ───
document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initChips();
    initPrediction();
    initStatsCounter();
    initScrollReveal();
});

// ─── Dark Mode Toggle ───
function initThemeToggle() {
    const toggle = document.getElementById('theme-toggle');
    const icon = document.getElementById('theme-icon');
    const saved = localStorage.getItem('theme');

    if (saved === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        icon.textContent = '☀️';
    }

    toggle.addEventListener('click', () => {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        if (isDark) {
            document.documentElement.removeAttribute('data-theme');
            icon.textContent = '🌙';
            localStorage.setItem('theme', 'light');
        } else {
            document.documentElement.setAttribute('data-theme', 'dark');
            icon.textContent = '☀️';
            localStorage.setItem('theme', 'dark');
        }
    });
}

// ─── Symptom Chip Interaction ───
function initChips() {
    const chipsContainer = document.getElementById('symptom-chips');
    const symptomsInput = document.getElementById('symptoms');

    chipsContainer.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (!chip) return;

        chip.classList.toggle('active');

        const activeChips = chipsContainer.querySelectorAll('.chip.active');
        const chipSymptoms = Array.from(activeChips).map(c => c.dataset.symptom);

        const currentText = symptomsInput.value;
        const manualSymptoms = currentText.split(',')
            .map(s => s.trim().toLowerCase())
            .filter(s => s && !document.querySelector(`.chip[data-symptom="${s}"]`));

        const allSymptoms = [...new Set([...manualSymptoms, ...chipSymptoms])];
        symptomsInput.value = allSymptoms.join(', ');
    });
}

// ─── Stats Counter Animation ───
function initStatsCounter() {
    const counters = document.querySelectorAll('.stat-number');
    const duration = 1500;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                counters.forEach(counter => {
                    const target = parseInt(counter.dataset.target);
                    const startTime = performance.now();

                    function update(currentTime) {
                        const elapsed = currentTime - startTime;
                        const progress = Math.min(elapsed / duration, 1);
                        const ease = 1 - Math.pow(1 - progress, 3);
                        counter.textContent = Math.floor(ease * target);
                        if (progress < 1) requestAnimationFrame(update);
                    }
                    requestAnimationFrame(update);
                });
                observer.disconnect();
            }
        });
    }, { threshold: 0.5 });

    const statsBar = document.querySelector('.stats-bar');
    if (statsBar) observer.observe(statsBar);
}

// ─── Scroll Reveal ───
function initScrollReveal() {
    const revealElements = document.querySelectorAll(
        '.helpline-card, .tip-card, .result-card'
    );
    revealElements.forEach(el => el.classList.add('reveal'));

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.15 });

    revealElements.forEach(el => observer.observe(el));
}

// ─── Main Prediction Logic ───
function initPrediction() {
    const predictBtn = document.getElementById('predict-btn');
    const symptomsInput = document.getElementById('symptoms');
    const cityInput = document.getElementById('city');
    const resultsSection = document.getElementById('results-section');
    const btnLoader = document.getElementById('btn-loader');
    const btnText = predictBtn.querySelector('span');

    predictBtn.addEventListener('click', async () => {
        const symptomsText = symptomsInput.value;
        const cityText = cityInput.value;

        if (!symptomsText.trim() || !cityText.trim()) {
            alert('Please enter both your symptoms and your city/village.');
            return;
        }

        predictBtn.disabled = true;
        btnText.style.display = 'none';
        btnLoader.style.display = 'inline-block';
        resultsSection.classList.add('hidden');

        try {
            const prediction = analyzeSymptoms(symptomsText);
            displayIllnessResult(prediction);

            const hospitals = await fetchHospitals(cityText);
            displayHospitals(hospitals, cityText);

            resultsSection.classList.remove('hidden');

            resultsSection.querySelectorAll('.result-card').forEach(el => {
                el.classList.add('reveal');
                setTimeout(() => el.classList.add('visible'), 100);
            });
        } catch (error) {
            console.error('Error:', error);
            document.getElementById('hospital-results').innerHTML = `
                <div style="text-align:center; padding:20px 0;">
                    <p style="color:var(--text-muted);">Could not fetch hospitals. Please check your internet connection.</p>
                </div>`;
            resultsSection.classList.remove('hidden');
        } finally {
            predictBtn.disabled = false;
            btnText.style.display = 'inline';
            btnLoader.style.display = 'none';
        }
    });
}

function analyzeSymptoms(inputText) {
    const userSymptoms = inputText.toLowerCase().split(',').map(s => s.trim()).filter(s => s);

    let bestMatch = null;
    let highestScore = 0;

    diseaseDatabase.forEach(disease => {
        let matchCount = 0;
        disease.symptoms.forEach(dbSymptom => {
            userSymptoms.forEach(userSymptom => {
                if (userSymptom.includes(dbSymptom) || dbSymptom.includes(userSymptom)) {
                    matchCount++;
                }
            });
        });
        if (matchCount > highestScore) {
            highestScore = matchCount;
            bestMatch = disease;
        }
    });

    return { disease: bestMatch, score: highestScore };
}

function displayIllnessResult(prediction) {
    const container = document.getElementById('illness-result');

    if (!prediction.disease || prediction.score < 2) {
        container.innerHTML = `
            <div class="match-low">
                <strong>No definitive match found.</strong><br>
                <span style="font-size:0.9em; display:inline-block; margin-top:6px;">
                    Consult a doctor for accurate diagnosis. Your symptoms do not strongly correlate with common illnesses in our rule-based system.
                </span>
            </div>`;
        return;
    }

    const d = prediction.disease;
    const severityColor = d.severity === 'Serious' ? '#ef4444' : d.severity === 'Moderate' ? '#f59e0b' : '#22c55e';

    container.innerHTML = `
        <div class="match-high">
            <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
                <strong style="font-size:1.1rem;">${d.name}</strong>
                <span style="background:${severityColor}; color:white; padding:3px 10px; border-radius:50px; font-size:0.75rem; font-weight:600;">${d.severity}</span>
            </div>
            <p style="margin-bottom:8px;">Matched <strong>${prediction.score}</strong> symptom(s).</p>
            <p style="font-size:0.9em;">💊 <strong>Advice:</strong> ${d.advice}</p>
            <p style="font-size:0.82em; margin-top:10px; opacity:0.7;"><em>This is a rule-based lookup, not a medical AI. Visit a hospital for proper diagnosis.</em></p>
        </div>`;
}

// ──────────────────────────────────────────────
// HOSPITAL DETECTION — OpenStreetMap (free, real-time)
// Step 1: Nominatim geocodes city name → lat/lon
// Step 2: Overpass API finds hospitals within 15 km radius
// Fallback: Firebase Firestore if configured
// ──────────────────────────────────────────────

async function fetchHospitals(userCity) {
    // Try Firebase first if configured
    if (firestoreReady && db) {
        try {
            const { collection, getDocs } = await import("https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js");
            const hospitalsList = [];
            const normalizedCity = userCity.toLowerCase().trim();
            const querySnapshot = await getDocs(collection(db, 'hospitals'));
            querySnapshot.forEach((doc) => {
                const data = doc.data();
                if (data.city && data.city.toLowerCase().includes(normalizedCity)) {
                    hospitalsList.push({ id: doc.id, ...data });
                }
            });
            if (hospitalsList.length > 0) {
                console.log(`✅ Found ${hospitalsList.length} hospitals from Firebase.`);
                return hospitalsList;
            }
            console.log("⚠️ No Firebase results — falling back to OpenStreetMap.");
        } catch (e) {
            console.warn("Firebase query failed, falling back to OpenStreetMap.", e);
        }
    }

    // Fallback: OpenStreetMap Nominatim + Overpass
    return await fetchHospitalsFromOSM(userCity);
}

async function fetchHospitalsFromOSM(cityName) {
    // Step 1: Geocode city name to lat/lon using Nominatim
    const geoUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(cityName)}&format=json&limit=1`;
    const geoRes = await fetch(geoUrl, {
        headers: { 'User-Agent': 'HealthAssist-HackathonMVP/1.0' }
    });
    const geoData = await geoRes.json();

    if (!geoData || geoData.length === 0) {
        console.warn("Nominatim could not find location:", cityName);
        return [];
    }

    const lat = parseFloat(geoData[0].lat);
    const lon = parseFloat(geoData[0].lon);
    console.log(`📍 Geocoded "${cityName}" → ${lat}, ${lon}`);

    // Step 2: Query Overpass API for hospitals within 15 km
    const radius = 15000; // meters
    const overpassQuery = `
        [out:json][timeout:10];
        (
          node["amenity"="hospital"](around:${radius},${lat},${lon});
          way["amenity"="hospital"](around:${radius},${lat},${lon});
          relation["amenity"="hospital"](around:${radius},${lat},${lon});
        );
        out center 10;
    `;
    const overpassUrl = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery)}`;
    const overpassRes = await fetch(overpassUrl);
    const overpassData = await overpassRes.json();

    if (!overpassData.elements || overpassData.elements.length === 0) {
        console.warn("No hospitals found via Overpass near:", cityName);
        return [];
    }

    // Parse results
    const hospitals = overpassData.elements.map(el => {
        const tags = el.tags || {};
        return {
            name: tags.name || tags["name:en"] || "Unnamed Hospital",
            address: [tags["addr:street"], tags["addr:city"], tags["addr:postcode"]].filter(Boolean).join(", ") || `Near ${cityName}`,
            phone: tags.phone || tags["contact:phone"] || "Not available",
        };
    });

    console.log(`✅ Found ${hospitals.length} hospitals via OpenStreetMap.`);
    return hospitals;
}

function displayHospitals(hospitals, targetLocation) {
    const container = document.getElementById('hospital-results');

    if (hospitals.length === 0) {
        container.innerHTML = `
            <div style="text-align:center; padding:20px 0;">
                <p style="color:var(--text-muted);">No hospitals found near "<strong>${targetLocation}</strong>".</p>
                <p style="font-size:0.82rem; color:var(--text-muted); margin-top:8px;">Try a larger city name or check your spelling.</p>
            </div>`;
        return;
    }

    container.innerHTML = hospitals.map(h => `
        <div class="hospital-item">
            <div class="h-name">${h.name}</div>
            <div class="h-detail">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
                ${h.address}
            </div>
            <div class="h-detail">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                ${h.phone}
            </div>
        </div>
    `).join('');
}
