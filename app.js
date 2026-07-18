/* ============================================
   PharmaVente - Application Vendeur
   Gestion des ventes pharmaceutiques
   ============================================ */

// ============================================
// DONNÉES ET ÉTAT
// ============================================
const AppState = {
    vendorName: localStorage.getItem('pharma_vendor_name') || '',
    simulatorIP: localStorage.getItem('pharma_simulator_ip') || '192.168.1.100:5000',
    isConnected: false,
    currentScreen: 'splash',
    panierChifa: [],
    panierHors: [],
    historique: JSON.parse(localStorage.getItem('pharma_historique')) || [],
    operationCounter: parseInt(localStorage.getItem('pharma_op_counter')) || 1,

    // Base de données médicaments (exemple)
    baseMedicaments: [
        { id: 1, nom: 'Paracétamol 500mg', barcode: '1234567890123', prix: 120.00, stock: 45, categorie: 'Antalgique' },
        { id: 2, nom: 'Ibuprofène 400mg', barcode: '1234567890124', prix: 150.00, stock: 32, categorie: 'Anti-inflammatoire' },
        { id: 3, nom: 'Amoxicilline 1g', barcode: '1234567890125', prix: 280.00, stock: 18, categorie: 'Antibiotique' },
        { id: 4, nom: 'Oméprazole 20mg', barcode: '1234567890126', prix: 195.00, stock: 24, categorie: 'Anti-acide' },
        { id: 5, nom: 'Doliprane 1000mg', barcode: '1234567890127', prix: 135.00, stock: 56, categorie: 'Antalgique' },
        { id: 6, nom: 'Augmentin 1g', barcode: '1234567890128', prix: 450.00, stock: 12, categorie: 'Antibiotique' },
        { id: 7, nom: 'Spasfon', barcode: '1234567890129', prix: 210.00, stock: 30, categorie: 'Antispasmodique' },
        { id: 8, nom: 'Vitamine C 500mg', barcode: '1234567890130', prix: 85.00, stock: 67, categorie: 'Complément' },
    ]
};

// ============================================
// NAVIGATION
// ============================================
function navigateTo(screenId) {
    // Masquer tous les écrans
    document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));

    // Afficher l'écran demandé
    const target = document.getElementById(screenId);
    if (target) {
        target.classList.remove('hidden');
        AppState.currentScreen = screenId;

        // Actions spécifiques par écran
        if (screenId === 'historique') renderHistorique();
        if (screenId === 'base-medicaments') renderBaseMedicaments();
        if (screenId === 'connexion') checkConnexion();
        if (screenId === 'vente-chifa') resetVenteChifa();
        if (screenId === 'vente-hors-chifa') resetVenteHors();
    }

    window.scrollTo(0, 0);
}

function goBack() {
    navigateTo('main-menu');
}

// ============================================
// SPLASH SCREEN
// ============================================
function initSplash() {
    setTimeout(() => {
        document.getElementById('splash-screen').classList.add('hidden');

        if (AppState.vendorName) {
            document.getElementById('current-vendor').textContent = AppState.vendorName;
            navigateTo('main-menu');
        } else {
            navigateTo('login-screen');
        }
    }, 2500);
}

// ============================================
// CONNEXION
// ============================================
function initLogin() {
    const loginBtn = document.getElementById('login-btn');
    const vendorInput = document.getElementById('vendor-name');

    loginBtn.addEventListener('click', () => {
        const name = vendorInput.value.trim();
        if (!name) {
            showToast('Veuillez entrer votre nom', 'error');
            vendorInput.parentElement.classList.add('shake');
            setTimeout(() => vendorInput.parentElement.classList.remove('shake'), 400);
            return;
        }

        AppState.vendorName = name;
        localStorage.setItem('pharma_vendor_name', name);
        document.getElementById('current-vendor').textContent = name;

        showToast(`Bienvenue ${name} !`, 'success');
        navigateTo('main-menu');
    });

    vendorInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') loginBtn.click();
    });
}

function initLogout() {
    document.getElementById('logout-btn').addEventListener('click', () => {
        if (confirm('Voulez-vous vraiment vous déconnecter ?')) {
            AppState.vendorName = '';
            localStorage.removeItem('pharma_vendor_name');
            document.getElementById('vendor-name').value = '';
            navigateTo('login-screen');
            showToast('Déconnexion réussie', 'info');
        }
    });
}

// ============================================
// VENTE CHIFA
// ============================================
let medicamentActuel = null;

function resetVenteChifa() {
    AppState.panierChifa = [];
    medicamentActuel = null;
    document.getElementById('medicament-result').classList.add('hidden');
    document.getElementById('panier-section').classList.add('hidden');
    document.getElementById('manual-barcode').value = '';
    renderPanierChifa();
}

function initVenteChifa() {
    // Scanner manuel
    document.getElementById('search-barcode').addEventListener('click', searchMedicament);
    document.getElementById('manual-barcode').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') searchMedicament();
    });

    // Bouton caméra (simulation)
    document.getElementById('start-scan').addEventListener('click', () => {
        showToast('Caméra activée - Veuillez scanner le code-barres', 'info');
        // Simulation d'un scan après 2 secondes
        setTimeout(() => {
            const randomMed = AppState.baseMedicaments[Math.floor(Math.random() * AppState.baseMedicaments.length)];
            document.getElementById('manual-barcode').value = randomMed.barcode;
            searchMedicament();
        }, 2000);
    });

    // Ajouter au panier
    document.getElementById('add-to-cart-chifa').addEventListener('click', addToPanierChifa);

    // Envoyer
    document.getElementById('envoyer-chifa').addEventListener('click', envoyerChifa);
}

function searchMedicament() {
    const barcode = document.getElementById('manual-barcode').value.trim();
    if (!barcode) {
        showToast('Veuillez entrer un code-barres', 'warning');
        return;
    }

    const med = AppState.baseMedicaments.find(m => m.barcode === barcode);

    if (med) {
        medicamentActuel = med;
        document.getElementById('med-nom').textContent = med.nom;
        document.getElementById('med-barcode').textContent = med.barcode;
        document.getElementById('med-prix').textContent = med.prix.toFixed(2) + ' DA';
        document.getElementById('med-stock').textContent = med.stock + ' unités';

        const stockEl = document.getElementById('med-stock');
        stockEl.className = 'detail-value ' + (med.stock > 20 ? 'stock-ok' : med.stock > 5 ? 'stock-low' : 'stock-empty');

        updatePrixTotal();
        document.getElementById('medicament-result').classList.remove('hidden');
        showToast('Médicament trouvé : ' + med.nom, 'success');
    } else {
        showToast('Médicament non trouvé', 'error');
        document.getElementById('medicament-result').classList.add('hidden');
    }
}

function changeQty(delta) {
    const input = document.getElementById('qty-input');
    let val = parseInt(input.value) + delta;
    if (val < 1) val = 1;
    if (medicamentActuel && val > medicamentActuel.stock) {
        showToast('Stock insuffisant', 'warning');
        val = medicamentActuel.stock;
    }
    input.value = val;
    updatePrixTotal();
}

function updatePrixTotal() {
    if (!medicamentActuel) return;
    const qty = parseInt(document.getElementById('qty-input').value) || 1;
    const total = medicamentActuel.prix * qty;
    document.getElementById('prix-total').value = total.toFixed(2) + ' DA';
}

document.getElementById('qty-input').addEventListener('input', updatePrixTotal);

function addToPanierChifa() {
    if (!medicamentActuel) return;

    const qty = parseInt(document.getElementById('qty-input').value) || 1;
    const mode = document.getElementById('mode-consommation').value;
    const dureeNbr = document.getElementById('duree-nombre').value;
    const dureeUnit = document.getElementById('duree-unite').value;

    if (!mode) {
        showToast('Veuillez sélectionner le mode de consommation', 'warning');
        return;
    }

    const item = {
        id: Date.now(),
        medicament: medicamentActuel,
        quantite: qty,
        prixUnitaire: medicamentActuel.prix,
        prixTotal: medicamentActuel.prix * qty,
        modeConsommation: mode,
        duree: dureeNbr + ' ' + dureeUnit,
        type: 'chifa'
    };

    AppState.panierChifa.push(item);
    renderPanierChifa();

    // Réinitialiser
    document.getElementById('medicament-result').classList.add('hidden');
    document.getElementById('manual-barcode').value = '';
    document.getElementById('mode-consommation').value = '';
    document.getElementById('duree-nombre').value = '7';
    medicamentActuel = null;

    showToast('Article ajouté au panier', 'success');
}

function renderPanierChifa() {
    const container = document.getElementById('panier-items');
    const section = document.getElementById('panier-section');
    const countEl = document.getElementById('panier-count');
    const totalEl = document.getElementById('panier-total-prix');

    if (AppState.panierChifa.length === 0) {
        section.classList.add('hidden');
        return;
    }

    section.classList.remove('hidden');
    countEl.textContent = AppState.panierChifa.length + ' article(s)';

    const total = AppState.panierChifa.reduce((sum, item) => sum + item.prixTotal, 0);
    totalEl.textContent = total.toFixed(2) + ' DA';

    container.innerHTML = AppState.panierChifa.map((item, index) => `
        <div class="panier-item">
            <div class="item-icon"><i class="fas fa-capsules"></i></div>
            <div class="item-details">
                <div class="item-name">${item.medicament.nom}</div>
                <div class="item-meta">${item.quantite} x ${item.prixUnitaire.toFixed(2)} DA | ${item.modeConsommation}</div>
            </div>
            <div class="item-price">${item.prixTotal.toFixed(2)} DA</div>
            <button class="btn-remove" onclick="removeFromPanierChifa(${index})">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `).join('');
}

function removeFromPanierChifa(index) {
    AppState.panierChifa.splice(index, 1);
    renderPanierChifa();
    showToast('Article retiré', 'info');
}

async function envoyerChifa() {
    if (AppState.panierChifa.length === 0) {
        showToast('Le panier est vide', 'warning');
        return;
    }

    const operation = {
        id: generateOperationId(),
        type: 'chifa',
        vendeur: AppState.vendorName,
        date: new Date().toISOString(),
        articles: [...AppState.panierChifa],
        total: AppState.panierChifa.reduce((sum, item) => sum + item.prixTotal, 0),
        status: 'attente'
    };

    // Envoyer au simulateur
    try {
        const response = await fetch(`http://${AppState.simulatorIP}/api/vente`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(operation)
        });

        if (response.ok) {
            operation.status = 'attente';
            showToast('Opération envoyée au simulateur', 'success');
        } else {
            throw new Error('Erreur serveur');
        }
    } catch (e) {
        // Mode hors ligne - stocker localement
        operation.status = 'attente';
        showToast('Mode hors ligne - Opération enregistrée localement', 'warning');
    }

    // Sauvegarder dans l'historique
    AppState.historique.unshift(operation);
    saveHistorique();

    // Réinitialiser
    resetVenteChifa();
    navigateTo('main-menu');
    showToast('Vente Chifa enregistrée : ' + operation.id, 'success');
}

// ============================================
// VENTE HORS CHIFA
// ============================================
function resetVenteHors() {
    AppState.panierHors = [];
    document.getElementById('hors-med-nom').value = '';
    document.getElementById('hors-qty').value = '1';
    document.getElementById('hors-prix').value = '';
    document.getElementById('hors-panier').classList.add('hidden');
    renderPanierHors();
}

function initVenteHors() {
    document.getElementById('add-hors-item').addEventListener('click', addToPanierHors);
    document.getElementById('envoyer-hors').addEventListener('click', envoyerHors);
}

function changeHorsQty(delta) {
    const input = document.getElementById('hors-qty');
    let val = parseInt(input.value) + delta;
    if (val < 1) val = 1;
    input.value = val;
}

function addToPanierHors() {
    const nom = document.getElementById('hors-med-nom').value.trim();
    const qty = parseInt(document.getElementById('hors-qty').value) || 1;
    const prix = parseFloat(document.getElementById('hors-prix').value) || 0;

    if (!nom) {
        showToast('Veuillez entrer le nom du médicament', 'warning');
        return;
    }
    if (prix <= 0) {
        showToast('Veuillez entrer un prix valide', 'warning');
        return;
    }

    const item = {
        id: Date.now(),
        nom: nom,
        quantite: qty,
        prixUnitaire: prix,
        prixTotal: prix * qty,
        type: 'hors-chifa'
    };

    AppState.panierHors.push(item);
    renderPanierHors();

    // Réinitialiser
    document.getElementById('hors-med-nom').value = '';
    document.getElementById('hors-qty').value = '1';
    document.getElementById('hors-prix').value = '';

    showToast('Article ajouté', 'success');
}

function renderPanierHors() {
    const container = document.getElementById('hors-items');
    const section = document.getElementById('hors-panier');
    const countEl = document.getElementById('hors-count');
    const totalEl = document.getElementById('hors-total');

    if (AppState.panierHors.length === 0) {
        section.classList.add('hidden');
        return;
    }

    section.classList.remove('hidden');
    countEl.textContent = AppState.panierHors.length;

    const total = AppState.panierHors.reduce((sum, item) => sum + item.prixTotal, 0);
    totalEl.textContent = total.toFixed(2) + ' DA';

    container.innerHTML = AppState.panierHors.map((item, index) => `
        <div class="panier-item">
            <div class="item-icon" style="background: rgba(245,158,11,0.1); color: var(--accent-hors);">
                <i class="fas fa-pills"></i>
            </div>
            <div class="item-details">
                <div class="item-name">${item.nom}</div>
                <div class="item-meta">${item.quantite} x ${item.prixUnitaire.toFixed(2)} DA</div>
            </div>
            <div class="item-price">${item.prixTotal.toFixed(2)} DA</div>
            <button class="btn-remove" onclick="removeFromPanierHors(${index})">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `).join('');
}

function removeFromPanierHors(index) {
    AppState.panierHors.splice(index, 1);
    renderPanierHors();
    showToast('Article retiré', 'info');
}

async function envoyerHors() {
    if (AppState.panierHors.length === 0) {
        showToast('Le panier est vide', 'warning');
        return;
    }

    const operation = {
        id: generateOperationId(),
        type: 'hors-chifa',
        vendeur: AppState.vendorName,
        date: new Date().toISOString(),
        articles: [...AppState.panierHors],
        total: AppState.panierHors.reduce((sum, item) => sum + item.prixTotal, 0),
        status: 'enregistre'
    };

    // Envoyer au simulateur
    try {
        const response = await fetch(`http://${AppState.simulatorIP}/api/vente-hors`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(operation)
        });

        if (response.ok) {
            showToast('Vente enregistrée dans le simulateur', 'success');
        } else {
            throw new Error('Erreur serveur');
        }
    } catch (e) {
        showToast('Mode hors ligne - Vente enregistrée localement', 'warning');
    }

    AppState.historique.unshift(operation);
    saveHistorique();

    resetVenteHors();
    navigateTo('main-menu');
    showToast('Vente Hors Chifa enregistrée : ' + operation.id, 'success');
}

// ============================================
// HISTORIQUE
// ============================================
let filtreActuel = 'tout';

function renderHistorique() {
    updateStats();
    filtrerHistorique(filtreActuel);
}

function updateStats() {
    const total = AppState.historique.length;
    const attente = AppState.historique.filter(op => op.status === 'attente').length;
    const termine = AppState.historique.filter(op => op.status === 'termine').length;

    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-attente').textContent = attente;
    document.getElementById('stat-termine').textContent = termine;
}

function filtrerHistorique(filtre) {
    filtreActuel = filtre;

    // Mettre à jour les boutons
    document.querySelectorAll('.filtre-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filtre === filtre);
    });

    let operations = AppState.historique;

    if (filtre !== 'tout') {
        operations = operations.filter(op => op.type === filtre);
    }

    const container = document.getElementById('historique-list');

    if (operations.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: var(--text-muted);">
                <i class="fas fa-inbox" style="font-size: 48px; margin-bottom: 16px; display: block; opacity: 0.5;"></i>
                <p>Aucune opération trouvée</p>
            </div>
        `;
        return;
    }

    container.innerHTML = operations.map(op => {
        const date = new Date(op.date);
        const dateStr = date.toLocaleDateString('fr-FR') + ' ' + date.toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'});
        const nbArticles = op.articles ? op.articles.length : 0;

        const statusConfig = {
            'attente': { class: 'status-attente', icon: 'fa-clock', text: 'En attente' },
            'cours': { class: 'status-cours', icon: 'fa-spinner', text: 'En cours' },
            'termine': { class: 'status-termine', icon: 'fa-check-circle', text: 'Terminé' },
            'refuse': { class: 'status-refuse', icon: 'fa-times-circle', text: 'Refusé' },
            'enregistre': { class: 'status-enregistre', icon: 'fa-save', text: 'Enregistré' }
        };

        const status = statusConfig[op.status] || statusConfig['attente'];
        const typeLabel = op.type === 'chifa' ? 'Vente Chifa' : 'Vente Hors Chifa';
        const typeIcon = op.type === 'chifa' ? 'fa-prescription-bottle-alt' : 'fa-shopping-basket';

        return `
            <div class="operation-card ${op.type}" onclick="showOperationDetail('${op.id}')">
                <div class="operation-header">
                    <span class="operation-id">${op.id}</span>
                    <span class="operation-type ${op.type}">
                        <i class="fas ${typeIcon}"></i> ${typeLabel}
                    </span>
                </div>
                <div class="operation-body">
                    <div class="operation-meds">${nbArticles} article(s)</div>
                    <div class="operation-count">${op.total.toFixed(2)} DA</div>
                </div>
                <div class="operation-footer">
                    <span class="operation-date">
                        <i class="far fa-calendar"></i> ${dateStr}
                    </span>
                    <span class="operation-status ${status.class}">
                        <i class="fas ${status.icon}"></i> ${status.text}
                    </span>
                </div>
            </div>
        `;
    }).join('');
}

function showOperationDetail(id) {
    const op = AppState.historique.find(o => o.id === id);
    if (!op) return;

    const date = new Date(op.date);
    const dateStr = date.toLocaleDateString('fr-FR') + ' à ' + date.toLocaleTimeString('fr-FR');

    const articlesHtml = op.articles.map(art => `
        <div style="display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--border-light);">
            <div>
                <div style="font-weight: 600; font-size: 14px;">${art.medicament ? art.medicament.nom : art.nom}</div>
                <div style="font-size: 12px; color: var(--text-light);">${art.quantite} x ${art.prixUnitaire.toFixed(2)} DA</div>
            </div>
            <div style="font-weight: 700; color: var(--primary);">${art.prixTotal.toFixed(2)} DA</div>
        </div>
    `).join('');

    const statusConfig = {
        'attente': { color: 'var(--warning)', text: 'En attente dans le simulateur' },
        'cours': { color: 'var(--info)', text: 'En cours de traitement' },
        'termine': { color: 'var(--success)', text: 'Terminé dans Chifa Office' },
        'refuse': { color: 'var(--danger)', text: 'Refusé / Erreur' },
        'enregistre': { color: 'var(--text-light)', text: 'Enregistré dans le simulateur' }
    };

    const status = statusConfig[op.status];

    document.getElementById('modal-title').textContent = 'Détail de l\'opération';
    document.getElementById('modal-body').innerHTML = `
        <div style="margin-bottom: 16px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                <span style="font-size: 12px; color: var(--text-light);">ID</span>
                <span style="font-weight: 600; font-family: monospace;">${op.id}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                <span style="font-size: 12px; color: var(--text-light);">Vendeur</span>
                <span style="font-weight: 600;">${op.vendeur}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                <span style="font-size: 12px; color: var(--text-light);">Date</span>
                <span>${dateStr}</span>
            </div>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;">
                <span style="font-size: 12px; color: var(--text-light);">Statut</span>
                <span style="color: ${status.color}; font-weight: 600;">
                    <i class="fas fa-circle" style="font-size: 8px; margin-right: 4px;"></i>
                    ${status.text}
                </span>
            </div>
        </div>

        <div style="background: var(--bg); border-radius: var(--radius); padding: 12px; margin-bottom: 16px;">
            <div style="font-weight: 600; margin-bottom: 8px; font-size: 14px;">Articles</div>
            ${articlesHtml}
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; padding-top: 12px; border-top: 2px solid var(--border);">
            <span style="font-size: 16px; font-weight: 700;">Total</span>
            <span style="font-size: 20px; font-weight: 700; color: var(--primary);">${op.total.toFixed(2)} DA</span>
        </div>
    `;

    document.getElementById('detail-modal').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('detail-modal').classList.add('hidden');
}

// ============================================
// CONNEXION
// ============================================
function initConnexion() {
    document.getElementById('simulator-ip').value = AppState.simulatorIP;

    document.getElementById('test-connexion').addEventListener('click', async () => {
        const ip = document.getElementById('simulator-ip').value.trim();
        if (!ip) {
            showToast('Veuillez entrer une adresse IP', 'warning');
            return;
        }

        AppState.simulatorIP = ip;
        localStorage.setItem('pharma_simulator_ip', ip);

        const btn = document.getElementById('test-connexion');
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner spin"></i> Test en cours...';
        btn.disabled = true;

        await checkConnexion();

        btn.innerHTML = originalText;
        btn.disabled = false;
    });

    document.getElementById('reconnect-btn').addEventListener('click', async () => {
        await checkConnexion();
    });
}

async function checkConnexion() {
    const statusCard = document.getElementById('connexion-status');
    const statusTitle = document.getElementById('status-title');
    const statusMessage = document.getElementById('status-message');
    const statusIcon = statusCard.querySelector('.status-icon i');

    try {
        const response = await fetch(`http://${AppState.simulatorIP}/api/ping`, {
            method: 'GET',
            timeout: 3000
        });

        if (response.ok) {
            AppState.isConnected = true;
            statusCard.className = 'status-card connected';
            statusIcon.className = 'fas fa-wifi';
            statusTitle.textContent = 'Connecté';
            statusMessage.textContent = 'Connexion au simulateur établie';

            // Sauvegarder la dernière connexion
            localStorage.setItem('pharma_last_ip', AppState.simulatorIP);
            localStorage.setItem('pharma_last_date', new Date().toISOString());
            updateLastConnexion();

            // Mettre à jour le texte du menu
            document.getElementById('connexion-status-text').textContent = 'Connecté';

            showToast('Connexion au simulateur réussie', 'success');
        } else {
            throw new Error('Erreur réponse');
        }
    } catch (e) {
        AppState.isConnected = false;
        statusCard.className = 'status-card disconnected';
        statusIcon.className = 'fas fa-wifi-slash';
        statusTitle.textContent = 'Déconnecté';
        statusMessage.textContent = 'Impossible de joindre le simulateur à ' + AppState.simulatorIP;

        document.getElementById('connexion-status-text').textContent = 'Déconnecté';

        showToast('Connexion échouée - Vérifiez l\'IP', 'error');
    }

    updateLastConnexion();
    updateNetworkInfo();
}

function updateLastConnexion() {
    const lastIP = localStorage.getItem('pharma_last_ip');
    const lastDate = localStorage.getItem('pharma_last_date');
    const section = document.getElementById('last-connexion');

    if (lastIP && lastDate) {
        section.classList.remove('hidden');
        document.getElementById('last-ip').textContent = lastIP;
        document.getElementById('last-date').textContent = new Date(lastDate).toLocaleString('fr-FR');
    }
}

function updateNetworkInfo() {
    // Informations réseau basiques
    document.getElementById('local-ip').textContent = '192.168.1.xxx';
    document.getElementById('connection-type').textContent = navigator.connection ? navigator.connection.effectiveType : 'WiFi';
}

// ============================================
// BASE MÉDICAMENTS
// ============================================
function initBaseMedicaments() {
    const searchInput = document.getElementById('search-med');
    const clearBtn = document.getElementById('clear-search');

    searchInput.addEventListener('input', () => {
        clearBtn.classList.toggle('hidden', !searchInput.value);
        renderBaseMedicaments(searchInput.value);
    });

    clearBtn.addEventListener('click', () => {
        searchInput.value = '';
        clearBtn.classList.add('hidden');
        renderBaseMedicaments();
    });
}

function renderBaseMedicaments(searchTerm = '') {
    const container = document.getElementById('medicaments-list');
    const countEl = document.getElementById('base-count');

    let meds = AppState.baseMedicaments;

    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        meds = meds.filter(m => 
            m.nom.toLowerCase().includes(term) || 
            m.barcode.includes(term) ||
            m.categorie.toLowerCase().includes(term)
        );
    }

    countEl.textContent = meds.length;

    if (meds.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; padding: 40px; color: var(--text-muted);">
                <i class="fas fa-search" style="font-size: 48px; margin-bottom: 16px; display: block; opacity: 0.5;"></i>
                <p>Aucun médicament trouvé</p>
            </div>
        `;
        return;
    }

    container.innerHTML = meds.map(med => `
        <div class="med-item">
            <div class="med-item-icon"><i class="fas fa-capsules"></i></div>
            <div class="med-item-info">
                <div class="med-item-name">${med.nom}</div>
                <div class="med-item-barcode">${med.barcode} | ${med.categorie}</div>
            </div>
            <div class="med-item-price">${med.prix.toFixed(2)} DA</div>
        </div>
    `).join('');
}

// ============================================
// UTILITAIRES
// ============================================
function generateOperationId() {
    const vendor = AppState.vendorName.substring(0, 3).toUpperCase();
    const num = String(AppState.operationCounter).padStart(3, '0');
    AppState.operationCounter++;
    localStorage.setItem('pharma_op_counter', AppState.operationCounter);
    return `V-${vendor}-${num}`;
}

function saveHistorique() {
    localStorage.setItem('pharma_historique', JSON.stringify(AppState.historique));
}

function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;

    const icons = {
        success: 'fa-check-circle',
        error: 'fa-times-circle',
        warning: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    };

    toast.innerHTML = `<i class="fas ${icons[type]}"></i> ${message}`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(20px)';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ============================================
// INITIALISATION
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    initSplash();
    initLogin();
    initLogout();
    initVenteChifa();
    initVenteHors();
    initConnexion();
    initBaseMedicaments();

    // Fermer modal en cliquant à l'extérieur
    document.getElementById('detail-modal').addEventListener('click', (e) => {
        if (e.target.id === 'detail-modal') closeModal();
    });

    // Empêcher le zoom sur double tap (mobile)
    let lastTouchEnd = 0;
    document.addEventListener('touchend', (e) => {
        const now = Date.now();
        if (now - lastTouchEnd <= 300) e.preventDefault();
        lastTouchEnd = now;
    }, false);
});

// Service Worker pour PWA
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {
        console.log('Service Worker non disponible');
    });
}
