// Theme Management
function updateThemeButtons(currentTheme) {
    const lightThemeBtn = document.getElementById('lightThemeBtn');
    const darkThemeBtn = document.getElementById('darkThemeBtn');

    if (lightThemeBtn && darkThemeBtn) {
        if (currentTheme === 'light') {
            lightThemeBtn.classList.add('active');
            darkThemeBtn.classList.remove('active');
        } else {
            darkThemeBtn.classList.add('active');
            lightThemeBtn.classList.remove('active');
        }
    }
}

function initializeTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.body.classList.add(`${savedTheme}-theme`);
    updateThemeButtons(savedTheme);
}

function toggleTheme() {
    let currentTheme = '';
    if (document.body.classList.contains('light-theme')) {
        document.body.classList.remove('light-theme');
        document.body.classList.add('dark-theme');
        localStorage.setItem('theme', 'dark');
        currentTheme = 'dark';
    } else {
        document.body.classList.remove('dark-theme');
        document.body.classList.add('light-theme');
        localStorage.setItem('theme', 'light');
        currentTheme = 'light';
    }
    updateThemeButtons(currentTheme);
    // Re-initialize particles to update their color based on new theme
    const canvas = document.getElementById('particles-canvas');
    if (canvas) {
        initParticles(); // Call the particle initialization function
    }
}

// Modal Management
function setupModalCloseHandlers() {
    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.addEventListener('click', function() {
            const modalId = this.dataset.modalId;
            closeModal(modalId);
        });
    });

    window.addEventListener('click', (event) => {
        if (event.target.classList.contains('modal')) {
            closeModal(event.target.id);
        }
    });
}

function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'flex';
        document.body.style.overflow = 'hidden'; // Prevent scrolling when modal is open
    }
}

function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.style.display = 'none';
        document.body.style.overflow = 'auto'; // Restore scrolling
    }
}

// Particle Animation for Login Page
let particles = [];
let animationFrameId; // To store the requestAnimationFrame ID

function setCanvasSize() {
    const canvas = document.getElementById('particles-canvas');
    if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
}

function Particle(x, y, directionX, directionY, size, color) {
    this.x = x;
    this.y = y;
    this.directionX = directionX;
    this.directionY = directionY;
    this.size = size;
    this.color = color;
}

Particle.prototype.draw = function(ctx) {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2, false);
    ctx.fillStyle = this.color;
    ctx.fill();
}

Particle.prototype.update = function(canvas) {
    if (this.x + this.size > canvas.width || this.x - this.size < 0) {
        this.directionX = -this.directionX;
    }
    if (this.y + this.size > canvas.height || this.y - this.size < 0) {
        this.directionY = -this.directionY;
    }

    this.x += this.directionX;
    this.y += this.directionY;
}

function initParticles() {
    const canvas = document.getElementById('particles-canvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    particles = [];
    const numParticles = 100; 
    const currentTheme = localStorage.getItem('theme') || 'light';
    const particleColor = currentTheme === 'light' ? 'rgba(0,0,0,0.8)' : 'rgba(255,255,255,0.8)';

    for (let i = 0; i < numParticles; i++) {
        let size = (Math.random() * 2) + 1; 
        let x = Math.random() * (canvas.width - size * 2) + size;
        let y = Math.random() * (canvas.height - size * 2) + size;
        let directionX = (Math.random() * 0.5) - 0.25; 
        let directionY = (Math.random() * 0.5) - 0.25;
        let color = particleColor; 

        particles.push(new Particle(x, y, directionX, directionY, size, color));
    }

    // If animation is already running, cancel it before starting a new one
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }
    animateParticles();
}

function connectParticles() {
    const canvas = document.getElementById('particles-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const maxDistance = 100; 
    const currentTheme = localStorage.getItem('theme') || 'light';
    const lineColor = currentTheme === 'light' ? 'rgba(0,0,0,' : 'rgba(255,255,255,';

    for (let a = 0; a < particles.length; a++) {
        for (let b = a; b < particles.length; b++) {
            let distance = ((particles[a].x - particles[b].x) * (particles[a].x - particles[b].x)) +
                           ((particles[a].y - particles[b].y) * (particles[a].y - particles[b].y));
            
            if (distance < (maxDistance * maxDistance)) {
                let opacityValue = 1 - (distance / (maxDistance * maxDistance));
                ctx.strokeStyle = lineColor + opacityValue + ')';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(particles[a].x, particles[a].y);
                ctx.lineTo(particles[b].x, particles[b].y);
                ctx.stroke();
            }
        }
    }
}

function animateParticles() {
    const canvas = document.getElementById('particles-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = 0; i < particles.length; i++) {
        particles[i].update(canvas);
        particles[i].draw(ctx);
    }
    connectParticles();

    animationFrameId = requestAnimationFrame(animateParticles);
}

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    initializeTheme();
    setupModalCloseHandlers();
    initializeWhatsAppConnectionControls();
    
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            if (typeof firebase !== 'undefined' && firebase.auth) {
                firebase.auth().signOut().then(() => {
                    window.location.href = 'index.html';
                }).catch((error) => {
                    console.error("Error signing out: ", error);
                    alert("Error signing out: " + error.message);
                });
            } else {
                console.error("Firebase auth not initialized.");
            }
        });
    }
    
    const lightThemeBtn = document.getElementById('lightThemeBtn');
    const darkThemeBtn = document.getElementById('darkThemeBtn');

    if (lightThemeBtn && darkThemeBtn) {
        lightThemeBtn.addEventListener('click', () => {
            if (document.body.classList.contains('dark-theme')) { 
                toggleTheme();
            }
        });

        darkThemeBtn.addEventListener('click', () => {
            if (document.body.classList.contains('light-theme')) { 
                toggleTheme();
            }
        });
    }

    // Initialize particles only if on the login page
    const canvas = document.getElementById('particles-canvas');
    if (canvas) { 
        setCanvasSize();
        initParticles();
        window.addEventListener('resize', () => {
            setCanvasSize();
            initParticles(); 
        });
    }
});

// Funções de Carregamento e Gerenciamento de Dados (Globalizadas)

function getWhatsAppApiBase() {
    const customBase = window.WHATSAPP_API_BASE || localStorage.getItem('whatsappApiBase');
    const baseUrl = customBase || 'https://whatsapp-crm-production-eef9.up.railway.app';
    return `${baseUrl.replace(/\/$/, '')}/api/whatsapp`;
}

async function getFirebaseAuthHeaders() {
    const user = firebase.auth().currentUser;
    if (!user) {
        throw new Error('Usuário não autenticado.');
    }

    const token = await user.getIdToken();
    return {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
    };
}

function getWhatsAppConnectionElements() {
    return {
        status: document.getElementById('whatsappConnectionStatus'),
        qrContainer: document.getElementById('whatsappQrContainer'),
        qrImage: document.getElementById('whatsappQrImage'),
        connectButton: document.getElementById('connectWhatsappBtn'),
        refreshButton: document.getElementById('refreshWhatsappStatusBtn'),
        disconnectButton: document.getElementById('disconnectWhatsappBtn'),
        testNumber: document.getElementById('whatsappTestNumber'),
        testMessage: document.getElementById('whatsappTestMessage'),
        testSendButton: document.getElementById('sendWhatsappTestBtn')
    };
}

function updateWhatsAppConnectionUI(status, qrCode, details) {
    const elements = getWhatsAppConnectionElements();
    if (!elements.status) return;

    const statusMap = {
        disconnected: 'desconectado',
        initializing: 'inicializando',
        qr_ready: 'aguardando leitura do QR Code',
        ready: 'conectado'
    };

    const label = statusMap[status] || status || 'desconhecido';
    elements.status.textContent = details ? `Status: ${label} - ${details}` : `Status: ${label}`;

    if (elements.qrContainer && elements.qrImage) {
        if (qrCode) {
            elements.qrContainer.style.display = 'block';
            elements.qrImage.src = qrCode;
        } else {
            elements.qrContainer.style.display = 'none';
            elements.qrImage.removeAttribute('src');
        }
    }
}

async function loadWhatsAppConnectionStatus(userId) {
    const elements = getWhatsAppConnectionElements();
    if (!elements.status || !userId) return;

    try {
        const headers = await getFirebaseAuthHeaders();
        const response = await fetch(`${getWhatsAppApiBase()}/status/${userId}`, {
            headers
        });
        const data = await response.json();

        updateWhatsAppConnectionUI(data.status, data.qrCode);
    } catch (error) {
        console.error('Erro ao carregar status do WhatsApp:', error);
        updateWhatsAppConnectionUI('disconnected', null, 'backend offline');
    }
}

async function connectWhatsAppByQr() {
    const user = firebase.auth().currentUser;
    if (!user) {
        alert('UsuÃ¡rio nÃ£o autenticado. Por favor, faÃ§a login novamente.');
        return;
    }

    updateWhatsAppConnectionUI('initializing', null);

    try {
        const headers = await getFirebaseAuthHeaders();
        const response = await fetch(`${getWhatsAppApiBase()}/connect`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ userId: user.uid })
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'NÃ£o foi possÃ­vel iniciar a conexÃ£o.');
        }

        updateWhatsAppConnectionUI(data.status, data.qrCode);
    } catch (error) {
        console.error('Erro ao conectar WhatsApp:', error);
        alert('Erro ao conectar WhatsApp: ' + error.message);
        updateWhatsAppConnectionUI('disconnected', null);
    }
}

async function disconnectWhatsAppSession() {
    const user = firebase.auth().currentUser;
    if (!user) {
        alert('UsuÃ¡rio nÃ£o autenticado. Por favor, faÃ§a login novamente.');
        return;
    }

    try {
        const headers = await getFirebaseAuthHeaders();
        const response = await fetch(`${getWhatsAppApiBase()}/disconnect`, {
            method: 'POST',
            headers,
            body: JSON.stringify({ userId: user.uid })
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || 'NÃ£o foi possÃ­vel desconectar.');
        }

        updateWhatsAppConnectionUI('disconnected', null);
        alert('WhatsApp desconectado com sucesso.');
    } catch (error) {
        console.error('Erro ao desconectar WhatsApp:', error);
        alert('Erro ao desconectar WhatsApp: ' + error.message);
    }
}

async function sendWhatsAppTestMessage() {
    const user = firebase.auth().currentUser;
    const elements = getWhatsAppConnectionElements();

    if (!user) {
        alert('UsuÃƒÂ¡rio nÃƒÂ£o autenticado. Por favor, faÃƒÂ§a login novamente.');
        return;
    }

    if (!elements.testNumber || !elements.testMessage) {
        return;
    }

    const to = elements.testNumber.value.trim();
    const message = elements.testMessage.value.trim();

    if (!to || !message) {
        alert('Preencha o nÃƒÂºmero e a mensagem de teste.');
        return;
    }

    try {
        const headers = await getFirebaseAuthHeaders();
        const response = await fetch(`${getWhatsAppApiBase()}/send-message`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                userId: user.uid,
                to,
                message
            })
        });
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.details || data.error || 'NÃƒÂ£o foi possÃƒÂ­vel enviar a mensagem de teste.');
        }

        alert('Mensagem de teste enviada com sucesso.');
    } catch (error) {
        console.error('Erro ao enviar mensagem de teste:', error);
        alert('Erro ao enviar mensagem de teste: ' + error.message);
    }
}

function initializeWhatsAppConnectionControls() {
    const elements = getWhatsAppConnectionElements();

    if (elements.connectButton) {
        elements.connectButton.addEventListener('click', connectWhatsAppByQr);
    }

    if (elements.refreshButton) {
        elements.refreshButton.addEventListener('click', () => {
            const user = firebase.auth().currentUser;
            if (!user) {
                alert('UsuÃ¡rio nÃ£o autenticado. Por favor, faÃ§a login novamente.');
                return;
            }
            loadWhatsAppConnectionStatus(user.uid);
        });
    }

    if (elements.disconnectButton) {
        elements.disconnectButton.addEventListener('click', disconnectWhatsAppSession);
    }

    if (elements.testSendButton) {
        elements.testSendButton.addEventListener('click', sendWhatsAppTestMessage);
    }
}

/**
 * Carrega aplicativos para os elementos <select> de formulários na página de clientes.
 * Esta função é para os dropdowns de seleção de aplicativo.
 * @param {string} userId - O ID do usuário logado.
 */
async function loadApplicationsForSelect(userId) {
    const selects = [
        document.getElementById('clientApplication'),
        document.getElementById('editClientApplication')
    ].filter(el => el); // Filtra elementos nulos caso não existam na página

    selects.forEach(select => {
        // Mantém a primeira opção "Selecione o Aplicativo"
        while (select.options.length > 1) select.remove(1);
    });

    try {
        // Busca aplicativos na subcoleção de aplicativos de clientes do usuário
        const snapshot = await db.collection('users').doc(userId).collection('clientApplications').orderBy('name', 'asc').get();
        snapshot.forEach(doc => {
            const app = doc.data();
            selects.forEach(select => {
                const option = document.createElement('option');
                option.value = app.name;
                option.textContent = app.name;
                select.appendChild(option);
            });
        });
    } catch (error) {
        console.error('Erro ao carregar aplicativos para seleção (clientes):', error);
    }
}

/**
 * Carrega servidores para os elementos <select> de formulários.
 * @param {string} userId - O ID do usuário logado.
 */
async function loadServersForSelect(userId) {
    const selects = [
        document.getElementById('clientServer'),
        document.getElementById('editClientServer')
    ].filter(el => el); // Filtra elementos nulos caso não existam na página

    selects.forEach(select => {
        // Mantém a primeira opção "Selecione o Servidor"
        while (select.options.length > 1) select.remove(1);
    });

    try {
        // Busca servidores na subcoleção do usuário
        const snapshot = await db.collection('users').doc(userId).collection('servers').orderBy('name', 'asc').get();
        snapshot.forEach(doc => {
            const server = doc.data();
            selects.forEach(select => {
                const option = document.createElement('option');
                option.value = server.name;
                option.textContent = server.name;
                select.appendChild(option);
            });
        });
    } catch (error) {
        console.error('Erro ao carregar servidores para seleção:', error);
    }
}

/**
 * Carrega e exibe a lista de clientes para o usuário logado.
 * @param {string} userId - O ID do usuário logado.
 */
function loadClients(userId) {
    const tableBody = document.getElementById('clientsTableBody');
    const clientCountElement = document.getElementById('clientCount'); // Novo elemento para a contagem
    if (!tableBody) return;

    // Primeiro, carrega as configurações do usuário para notificações e alertas
    db.collection('users').doc(userId).get().then(userDoc => {
        const enableNotifications = userDoc.exists && userDoc.data().enableDueDateNotifications !== undefined 
                                    ? userDoc.data().enableDueDateNotifications 
                                    : true; // Padrão: notificações ativadas

        // Carrega as configurações de cores e dias para alertas de vencimento
        const dueDateAlerts = userDoc.exists && userDoc.data().dueDateAlerts 
                              ? userDoc.data().dueDateAlerts 
                              : { // Valores padrão se não configurado
                                    expiredColor: '#dc3545',
                                    dueTomorrowColor: '#ff9800',
                                    soonYellowColor: '#ffc107',
                                    soonYellowDays: 3,
                                    soonBlueColor: '#007bff',
                                    soonBlueDays: 7
                                };

        // Em seguida, carrega os clientes
        db.collection('clients')
            .where('userId', '==', userId)
            .orderBy('createdAt', 'desc')
            .onSnapshot(snapshot => {
                tableBody.innerHTML = ''; // Limpa a tabela
                let clientCount = 0; // Inicializa o contador
                if (snapshot.empty) {
                    const noClientsRow = document.createElement('tr');
                    noClientsRow.innerHTML = `<td colspan="6" style="text-align: center; padding: 20px;">Nenhum cliente adicionado ainda.</td>`;
                    tableBody.appendChild(noClientsRow);
                } else {
                    snapshot.forEach(doc => {
                        const client = doc.data();
                        // Passa as configurações de notificação e alertas para createClientRow
                        const row = createClientRow(client, doc.id, enableNotifications, dueDateAlerts); 
                        tableBody.appendChild(row);
                        clientCount++; // Incrementa o contador para cada cliente
                    });
                }
                if (clientCountElement) {
                    clientCountElement.textContent = clientCount; // Atualiza a contagem no HTML
                }
            }, error => {
                console.error('Erro ao carregar clientes:', error);
                tableBody.innerHTML = `<td colspan="6" style="text-align: center; padding: 20px; color: var(--light-error);">Erro ao carregar clientes: ${error.message}</td>`;
                if (clientCountElement) {
                    clientCountElement.textContent = 'Erro'; // Indica erro na contagem
                }
            });
    }).catch(error => {
        console.error('Erro ao carregar configurações de usuário:', error);
        // Fallback para carregar clientes com configurações padrão se o documento do usuário não existir ou falhar
        db.collection('clients')
            .where('userId', '==', userId)
            .orderBy('createdAt', 'desc')
            .onSnapshot(snapshot => {
                tableBody.innerHTML = '';
                let clientCount = 0; // Inicializa o contador
                if (snapshot.empty) {
                    const noClientsRow = document.createElement('tr');
                    noClientsRow.innerHTML = `<td colspan="6" style="text-align: center; padding: 20px;">Nenhum cliente adicionado ainda.</td>`;
                    tableBody.appendChild(noClientsRow);
                } else {
                    snapshot.forEach(doc => {
                        const client = doc.data();
                        const defaultAlerts = {
                            expiredColor: '#dc3545',
                            dueTomorrowColor: '#ff9800',
                            soonYellowColor: '#ffc107',
                            soonYellowDays: 3,
                            soonBlueColor: '#007bff',
                            soonBlueDays: 7
                        };
                        const row = createClientRow(client, doc.id, true, defaultAlerts); 
                        tableBody.appendChild(row);
                        clientCount++; // Incrementa o contador
                    });
                }
                if (clientCountElement) {
                    clientCountElement.textContent = clientCount; // Atualiza a contagem no HTML
                }
            }, error => {
                console.error('Erro ao carregar clientes:', error);
                tableBody.innerHTML = `<td colspan="6" style="text-align: center; padding: 20px; color: var(--light-error);">Erro ao carregar clientes: ${error.message}</td>`;
                if (clientCountElement) {
                    clientCountElement.textContent = 'Erro'; // Indica erro na contagem
                }
            });
    });
}

/**
 * Preenche o formulário de edição de cliente com os dados do cliente selecionado.
 * @param {object} client - O objeto cliente com seus dados.
 * @param {string} id - O ID do documento do cliente no Firestore.
 */
function populateEditForm(client, id) {
    document.getElementById('editClientId').value = id;
    document.getElementById('editClientName').value = client.name;
    document.getElementById('editClientUsername').value = client.username;
    document.getElementById('editClientPassword').value = client.password;
    document.getElementById('editClientMac').value = client.macAddress;
    document.getElementById('editClientKey').value = client.key;
    document.getElementById('editClientPrice').value = client.price;
    document.getElementById('editClientScreens').value = client.screens;
    document.getElementById('editClientDueDate').value = client.dueDate;
    document.getElementById('editClientPhone').value = client.phoneNumber || ''; 

    // Seleciona a opção correta nos dropdowns de Aplicativo e Servidor
    const appSelect = document.getElementById('editClientApplication');
    if (appSelect) {
        for (let i = 0; i < appSelect.options.length; i++) {
            if (appSelect.options[i].value === client.application) {
                appSelect.selectedIndex = i;
                break;
            }
        }
    }
    
    const serverSelect = document.getElementById('editClientServer');
    if (serverSelect) {
        for (let i = 0; i < serverSelect.options.length; i++) {
            if (serverSelect.options[i].value === client.server) {
                serverSelect.selectedIndex = i;
                break;
            }
        }
    }
}

/**
 * Cria uma linha HTML para a tabela de clientes.
 * @param {object} client - O objeto cliente.
 * @param {string} id - O ID do documento do cliente.
 * @param {boolean} enableNotifications - Se as notificações de vencimento estão ativadas.
 * @param {object} dueDateAlerts - Objeto com as configurações de cores e dias para alertas.
 * @returns {HTMLTableRowElement} A linha da tabela criada.
 */
function createClientRow(client, id, enableNotifications, dueDateAlerts) { 
    const row = document.createElement('tr');
    
    // Correção: Adiciona 'T00:00:00' para garantir que a data seja interpretada no fuso horário local
    const dueDate = new Date(client.dueDate + 'T00:00:00'); 
    
    const today = new Date();
    today.setHours(0, 0, 0, 0); // Zera horas, minutos, segundos para comparação de datas

    const diffTime = dueDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); // Diferença em dias

    let textColor = '';

    if (enableNotifications) {
        if (diffDays < 0) {
            textColor = dueDateAlerts.expiredColor; // Vencido (qualquer dia no passado)
        } else if (diffDays === 0) {
            textColor = dueDateAlerts.expiredColor; // Vence hoje
        } else if (diffDays === 1) {
            textColor = dueDateAlerts.dueTomorrowColor; // Vence amanhã
        } else if (diffDays <= dueDateAlerts.soonYellowDays) {
            textColor = dueDateAlerts.soonYellowColor; // Vence em breve (amarelo)
        } else if (diffDays <= dueDateAlerts.soonBlueDays) {
            textColor = dueDateAlerts.soonBlueColor; // Vence em breve (azul)
        }
    }
    
    if (textColor) {
        row.style.color = textColor;
        row.style.fontWeight = 'bold';
    }

    const formattedDate = dueDate.toLocaleDateString('pt-BR');
    
    row.innerHTML = `
        <td>${client.name}</td>
        <td>${client.username}</td>
        <td>${client.application}</td>
        <td>${client.server}</td>
        <td>${formattedDate}</td>
        <td>
            <button class="action-btn renew" data-id="${id}" data-date="${client.dueDate}" title="Renovar +1 Mês">
                <i class="fas fa-sync-alt"></i>
            </button>
            <button class="action-btn edit" data-id="${id}" title="Editar Cliente">
                <i class="fas fa-edit"></i>
            </button>
            <button class="action-btn whatsapp" data-id="${id}" data-name="${client.name}" data-phone="${client.phoneNumber || ''}" title="Enviar WhatsApp">
                <i class="fab fa-whatsapp"></i>
            </button>
            <!-- NOVO BOTÃO DE RENOVAR SERVIDOR -->
            <button class="action-btn renew-server" data-id="${id}" title="Renovar Servidor">
                <i class="fas fa-server"></i>
            </button>
            <button class="action-btn delete delete-client" data-id="${id}" title="Excluir Cliente">
                <i class="fas fa-trash"></i>
            </button>
        </td>
    `;

    // Adicionar eventos para os botões
    row.querySelector('.renew').addEventListener('click', async () => {
        const currentDueDateStr = row.querySelector('.renew').dataset.date;
        // Correção: Adiciona 'T00:00:00' para garantir que a data seja interpretada no fuso horário local
        const currentDueDate = new Date(currentDueDateStr + 'T00:00:00'); 

        const newDueDate = new Date(currentDueDate.getFullYear(), currentDueDate.getMonth() + 1, currentDueDate.getDate());
        
        const formattedNewDate = newDueDate.toISOString().split('T')[0]; 

        try {
            await db.collection('clients').doc(id).update({ dueDate: formattedNewDate, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
            alert('Data de vencimento do cliente renovada com sucesso!');
        } catch (error) {
            console.error('Erro ao renovar cliente:', error);
            alert('Erro ao renovar cliente: ' + error.message);
        }
    });

    row.querySelector('.edit').addEventListener('click', async () => {
        try {
            const doc = await db.collection('clients').doc(id).get();
            if (doc.exists) {
                const clientData = doc.data();
                const user = firebase.auth().currentUser;
                if (user) {
                    // Recarrega os selects com os dados do usuário antes de popular o formulário
                    await loadApplicationsForSelect(user.uid); 
                    await loadServersForSelect(user.uid);      
                }
                populateEditForm(clientData, id);
                openModal('editClientModal');
            } else {
                alert('Cliente não encontrado.');
            }
        } catch (error) {
            console.error('Erro ao carregar cliente para edição:', error);
            alert('Erro ao carregar cliente para edição: ' + error.message);
        }
    });

    row.querySelector('.whatsapp').addEventListener('click', async function() { 
        const user = firebase.auth().currentUser;
        if (!user) {
            alert('Usuário não autenticado. Por favor, faça login novamente.');
            return;
        }

        const currentClientForWhatsapp = {
            id,
            name: client.name, 
            phone: client.phoneNumber || '', 
            username: client.username,
            password: client.password,
            application: client.application,
            server: client.server,
            macAddress: client.macAddress,
            key: client.key,
            price: client.price,
            screens: client.screens,
            dueDate: client.dueDate
        };
        
        try {
            const querySnapshot = await db.collection('whatsappMessages')
                .where('userId', '==', user.uid)
                .get();
            
            let message = "Olá {client}, sua assinatura está prestes a expirar. Por favor, renove para evitar a interrupção do serviço.";
            
            if (!querySnapshot.empty) {
                querySnapshot.forEach(doc => {
                    message = doc.data().message;
                });
            } else {
                message = "Olá {client}, sua assinatura está prestes a expirar. Por favor, renove para evitar a interrupção do serviço.\n\nDetalhes:\nUsuário: {username}\nSenha: {password}\nAplicativo: {application}\nServidor: {server}\nEndereço MAC: {macAddress}\nChave: {key}\nPreço: {price}\nNúmero de Telas: {screens}\nData de Vencimento: {dueDate}\nNúmero de WhatsApp: {whatsappNumber}";
            }
            
            let finalMessage = message
                .replace(/{client}/g, currentClientForWhatsapp.name)
                .replace(/{username}/g, currentClientForWhatsapp.username)
                .replace(/{password}/g, currentClientForWhatsapp.password)
                .replace(/{application}/g, currentClientForWhatsapp.application)
                .replace(/{server}/g, currentClientForWhatsapp.server)
                .replace(/{macAddress}/g, currentClientForWhatsapp.macAddress)
                .replace(/{key}/g, currentClientForWhatsapp.key)
                .replace(/{price}/g, currentClientForWhatsapp.price.toFixed(2)) 
                .replace(/{screens}/g, currentClientForWhatsapp.screens)
                // Correção: Adiciona 'T00:00:00' para garantir que a data seja interpretada no fuso horário local
                .replace(/{dueDate}/g, new Date(currentClientForWhatsapp.dueDate + 'T00:00:00').toLocaleDateString('pt-BR'))
                .replace(/{whatsappNumber}/g, currentClientForWhatsapp.phone); 
            
            const whatsappPreview = document.getElementById('whatsappPreview');
            const whatsappNumber = document.getElementById('whatsappNumber');
            if (whatsappPreview) whatsappPreview.value = finalMessage;
            if (whatsappNumber) whatsappNumber.value = currentClientForWhatsapp.phone; 

            openModal('whatsappModal');
        } catch (error) {
            console.error('Erro ao carregar mensagem do WhatsApp:', error);
            alert('Erro ao carregar mensagem do WhatsApp: ' + error.message);
        }
    });

    // Adicionar evento para o novo botão "Renovar Servidor"
    row.querySelector('.renew-server').addEventListener('click', async () => {
        const user = firebase.auth().currentUser;
        if (!user) {
            alert('Usuário não autenticado. Por favor, faça login novamente.');
            return;
        }

        try {
            // 1. Buscar o servidor associado a este cliente
            const serverSnapshot = await db.collection('users').doc(user.uid).collection('servers')
                                        .where('name', '==', client.server) // client.server contém o nome do servidor
                                        .limit(1)
                                        .get();

            if (serverSnapshot.empty) {
                alert('Servidor não encontrado para este cliente.');
                return;
            }

            const serverDoc = serverSnapshot.docs[0];
            const serverData = serverDoc.data();

            // 2. Preencher o modal renewServerModal com os dados do servidor
            document.getElementById('renewServerModalTitle').textContent = `Renovar Servidor: ${serverData.name}`;
            document.getElementById('renewServerName').textContent = serverData.name;
            document.getElementById('renewServerUrl').textContent = serverData.url || 'N/A';
            
            let costPerCredit = 0;
            if (serverData.qtdCreditosPacote > 0) {
                costPerCredit = serverData.precoPacote / serverData.qtdCreditosPacote;
            }
            document.getElementById('renewCostPerCredit').textContent = `R$ ${costPerCredit.toFixed(2).replace('.', ',')}`;

            // 3. Adicionar evento para o botão "Abrir Servidor" dentro do modal
            const openRenewServerBtn = document.getElementById('openRenewServerBtn');
            if (openRenewServerBtn) {
                openRenewServerBtn.onclick = () => { // Usar onclick para sobrescrever o evento anterior
                    if (serverData.url) {
                        window.open(serverData.url, '_blank');
                    } else {
                        alert('URL do servidor não disponível.');
                    }
                };
            }

            // 4. Abrir o modal
            openModal('renewServerModal');

        } catch (error) {
            console.error('Erro ao carregar dados do servidor para renovação:', error);
            alert('Erro ao carregar dados do servidor para renovação: ' + error.message);
        }
    });

    row.querySelector('.delete-client').addEventListener('click', async () => {
        if (confirm('Tem certeza que deseja excluir este cliente? Esta ação é irreversível!')) {
            try {
                await db.collection('clients').doc(id).delete();
                alert('Cliente excluído com sucesso!');
            } catch (error) {
                console.error('Erro ao excluir cliente:', error);
                alert('Erro ao excluir cliente: ' + error.message);
            }
        }
    });

    return row;
}

/**
 * Carrega e exibe a lista de aplicativos do usuário no modal de gerenciamento da página de CLIENTES.
 * @param {string} userId - O ID do usuário logado.
 */
async function loadApplicationsForClients(userId) {
    const appsList = document.getElementById('appsList'); // Usado em clients.html
    if (!appsList) return; // Garante que só execute na página de clientes
    appsList.innerHTML = '';

    try {
        // Busca aplicativos na subcoleção de aplicativos de clientes do usuário
        const snapshot = await db.collection('users').doc(userId).collection('clientApplications').orderBy('name', 'asc').get();
        if (snapshot.empty) {
            appsList.innerHTML = '<p class="text-muted">Nenhum aplicativo de cliente adicionado ainda.</p>';
        } else {
            snapshot.forEach(doc => {
                const app = doc.data();
                const item = document.createElement('div');
                item.className = 'item-card';
                item.innerHTML = `
                    <div>
                        <i class="fas fa-th-large item-icon"></i> <strong>${app.name}</strong>
                        ${app.url ? `<div class="text-muted">${app.url}</div>` : ''}
                    </div>
                    <div class="item-actions">
                        ${app.url ? `<button class="open-app" data-url="${app.url}"><i class="fas fa-external-link-alt"></i> Abrir</button>` : ''}
                        <button class="delete-item" data-id="${doc.id}" data-type="clientApplication">
                            <i class="fas fa-trash"></i> Excluir
                        </button>
                    </div>
                `;
                appsList.appendChild(item);

                // Adiciona event listener para o botão "Abrir"
                const openAppBtn = item.querySelector('.open-app');
                if (openAppBtn) {
                    openAppBtn.addEventListener('click', () => {
                        if (app.url) {
                            window.open(app.url, '_blank');
                        } else {
                            alert('URL do aplicativo não disponível.');
                        }
                    });
                }
            });

            // Adiciona event listeners para os botões "Excluir"
            appsList.querySelectorAll('.delete-item').forEach(btn => {
                btn.addEventListener('click', async function() {
                    const id = this.dataset.id;
                    const type = this.dataset.type; // Será 'clientApplication'
                    
                    if (confirm(`Tem certeza que deseja excluir este ${type}?`)) {
                        try {
                            // Exclui da subcoleção de aplicativos de clientes do usuário
                            await db.collection('users').doc(userId).collection('clientApplications').doc(id).delete();
                            loadApplicationsForClients(userId); // Recarrega a lista de gerenciamento
                            loadApplicationsForSelect(userId); // Recarrega os selects
                            alert(`${type} excluído com sucesso!`);
                        } catch (error) {
                            console.error(`Erro ao excluir ${type}:`, error);
                            alert(`Erro ao excluir ${type}: ` + error.message);
                        }
                    }
                });
            });
        }
    } catch (error) {
        console.error('Erro ao carregar aplicativos para gerenciamento (clientes):', error);
        appsList.innerHTML = '<p class="error-message">Erro ao carregar aplicativos.</p>';
    }
}

/**
 * Carrega e exibe a lista de aplicativos do usuário no modal de gerenciamento do DASHBOARD.
 * @param {string} userId - O ID do usuário logado.
 */
async function loadApplicationsForDashboard(userId) {
    const appsModalList = document.getElementById('appsModalList'); // Usado em dashboard.html
    if (!appsModalList) return; // Garante que só execute na página do dashboard
    appsModalList.innerHTML = '';

    try {
        // Busca aplicativos na subcoleção de aplicativos do dashboard do usuário
        const snapshot = await db.collection('users').doc(userId).collection('dashboardApplications').orderBy('name', 'asc').get();
        if (snapshot.empty) {
            appsModalList.innerHTML = '<p class="text-muted">Nenhum aplicativo adicionado ainda.</p>';
        } else {
            snapshot.forEach(doc => {
                const app = doc.data();
                const item = document.createElement('div');
                item.className = 'item-card';
                item.innerHTML = `
                    <div>
                        <i class="fas fa-th-large item-icon"></i> <strong>${app.name}</strong>
                        ${app.url ? `<div class="text-muted">${app.url}</div>` : ''}
                    </div>
                    <div class="item-actions">
                        ${app.url ? `<button class="open-app" data-url="${app.url}"><i class="fas fa-external-link-alt"></i> Abrir</button>` : ''}
                        <button class="delete-item" data-id="${doc.id}" data-type="dashboardApplication">
                            <i class="fas fa-trash"></i> Excluir
                        </button>
                    </div>
                `;
                appsModalList.appendChild(item);

                // Adiciona event listener para o botão "Abrir"
                const openAppBtn = item.querySelector('.open-app');
                if (openAppBtn) {
                    openAppBtn.addEventListener('click', () => {
                        if (app.url) {
                            window.open(app.url, '_blank');
                        } else {
                            alert('URL do aplicativo não disponível.');
                        }
                    });
                }
            });

            // Adiciona event listeners para os botões "Excluir"
            appsModalList.querySelectorAll('.delete-item').forEach(btn => {
                btn.addEventListener('click', async function() {
                    const id = this.dataset.id;
                    const type = this.dataset.type; // Será 'dashboardApplication'
                    
                    if (confirm(`Tem certeza que deseja excluir este ${type}?`)) {
                        try {
                            // Exclui da subcoleção de aplicativos do dashboard do usuário
                            await db.collection('users').doc(userId).collection('dashboardApplications').doc(id).delete();
                            loadApplicationsForDashboard(userId); // Recarrega a lista de gerenciamento
                            alert(`${type} excluído com sucesso!`);
                        } catch (error) {
                            console.error(`Erro ao excluir ${type}:`, error);
                            alert(`Erro ao excluir ${type}: ` + error.message);
                        }
                    }
                });
            });
        }
    } catch (error) {
        console.error('Erro ao carregar aplicativos para gerenciamento (dashboard):', error);
        appsModalList.innerHTML = '<p class="error-message">Erro ao carregar aplicativos.</p>';
    }
}

/**
 * Carrega e exibe a lista de servidores do usuário no modal de gerenciamento.
 * @param {string} userId - O ID do usuário logado.
 */
async function loadServersForManage(userId) {
    const serversList = document.getElementById('serversList'); // Usado em clients.html
    const serversModalList = document.getElementById('serversModalList'); // Usado em dashboard.html
    const targetList = serversList || serversModalList; // Seleciona o elemento correto

    if (!targetList) return;
    targetList.innerHTML = '';

    try {
        // Busca servidores na subcoleção do usuário
        const snapshot = await db.collection('users').doc(userId).collection('servers').orderBy('name', 'asc').get();
        if (snapshot.empty) {
            targetList.innerHTML = '<p class="text-muted">Nenhum servidor adicionado ainda.</p>';
        } else {
            snapshot.forEach(doc => {
                const server = doc.data();
                const item = document.createElement('div');
                item.className = 'item-card';
                item.innerHTML = `
                    <div>
                        <i class="fas fa-server item-icon"></i> <strong>${server.name}</strong>
                        ${server.url ? `<div class="text-muted">${server.url}</div>` : ''}
                        ${server.precoPacote !== undefined ? `<div class="text-muted">Preço Pacote: R$ ${server.precoPacote.toFixed(2).replace('.', ',')}</div>` : ''}
                        ${server.qtdCreditosPacote !== undefined ? `<div class="text-muted">Créditos: ${server.qtdCreditosPacote}</div>` : ''}
                    </div>
                    <div class="item-actions">
                        ${server.url ? `<button class="open-server" data-url="${server.url}"><i class="fas fa-external-link-alt"></i> Abrir</button>` : ''}
                        <button class="edit-server-btn"
                            data-id="${doc.id}"
                            data-name="${server.name}"
                            data-url="${server.url || ''}"
                            data-precopacote="${server.precoPacote || 0}"
                            data-qtdcreditospacote="${server.qtdCreditosPacote || 0}">
                            <i class="fas fa-edit"></i> Editar
                        </button>
                        <button class="view-cost-server"
                            data-name="${server.name}"
                            data-precopacote="${server.precoPacote || 0}"
                            data-qtdcreditospacote="${server.qtdCreditosPacote || 0}">
                            <i class="fas fa-dollar-sign"></i> Ver Custo
                        </button>
                        <button class="delete-item" data-id="${doc.id}" data-type="server">
                            <i class="fas fa-trash"></i> Excluir
                        </button>
                    </div>
                `;
                targetList.appendChild(item);

                // Adiciona event listener para o botão "Abrir"
                const openServerBtn = item.querySelector('.open-server');
                if (openServerBtn) {
                    openServerBtn.addEventListener('click', () => {
                        if (server.url) {
                            window.open(server.url, '_blank');
                        } else {
                            alert('URL do servidor não disponível.');
                        }
                    });
                }

                // Evento para o botão "Editar Servidor"
                item.querySelector('.edit-server-btn').addEventListener('click', function() {
                    const serverId = this.dataset.id;
                    const serverName = this.dataset.name;
                    const serverUrl = this.dataset.url;
                    const serverPrecoPacote = parseFloat(this.dataset.precopacote);
                    const serverQtdCreditosPacote = parseInt(this.dataset.qtdcreditospacote);

                    document.getElementById('editServerId').value = serverId;
                    document.getElementById('editServerName').value = serverName;
                    document.getElementById('editServerUrl').value = serverUrl;
                    document.getElementById('editServerPrecoPacote').value = serverPrecoPacote;
                    document.getElementById('editServerQtdCreditosPacote').value = serverQtdCreditosPacote;

                    openModal('editServerModal');
                });

                // Evento para o botão "Ver Custo"
                item.querySelector('.view-cost-server').addEventListener('click', function() {
                    const serverName = this.dataset.name;
                    const precoPacote = parseFloat(this.dataset.precopacote);
                    const qtdCreditosPacote = parseInt(this.dataset.qtdcreditospacote);

                    document.getElementById('viewCostModalTitle').textContent = `Custo do Servidor: ${serverName}`;
                    
                    let costPerCredit = 0;
                    // Adiciona verificação para qtdCreditosPacote ser maior que zero
                    if (qtdCreditosPacote > 0) { 
                        costPerCredit = precoPacote / qtdCreditosPacote;
                    }
                    document.getElementById('costPerCredit').textContent = `R$ ${costPerCredit.toFixed(2).replace('.', ',')}`;
                    
                    // Resetar a calculadora de custo total
                    document.getElementById('creditsToCalculate').value = 1;
                    document.getElementById('estimatedTotalCost').textContent = `R$ ${costPerCredit.toFixed(2).replace('.', ',')}`;

                    openModal('viewCostModal');
                });
            });

            // Adiciona event listeners para os botões "Excluir"
            targetList.querySelectorAll('.delete-item').forEach(btn => {
                btn.addEventListener('click', async function() {
                    const id = this.dataset.id;
                    const type = this.dataset.type; // Será 'server'
                    
                    if (confirm(`Tem certeza que deseja excluir este ${type}?`)) {
                        try {
                            // Exclui da subcoleção do usuário
                            await db.collection('users').doc(userId).collection('servers').doc(id).delete();
                            loadServersForManage(userId); // Recarrega a lista de gerenciamento
                            loadServersForSelect(userId); // Recarrega os selects
                            alert(`${type} excluído com sucesso!`);
                        } catch (error) {
                            console.error(`Erro ao excluir ${type}:`, error);
                            alert(`Erro ao excluir ${type}: ` + error.message);
                        }
                    }
                });
            });
        }
    } catch (error) {
        console.error('Erro ao carregar servidores para gerenciamento:', error);
        targetList.innerHTML = '<p class="error-message">Erro ao carregar servidores.</p>';
    }
}

/**
 * Carrega a mensagem de modelo do WhatsApp do usuário.
 * @param {string} userId - O ID do usuário logado.
 */
async function loadWhatsappMessage(userId) {
    const whatsappMessage = document.getElementById('whatsappMessage');
    if (!whatsappMessage) return;

    try {
        const querySnapshot = await db.collection('whatsappMessages')
            .where('userId', '==', userId)
            .get();

        if (!querySnapshot.empty) {
            querySnapshot.forEach(doc => {
                whatsappMessage.value = doc.data().message;
            });
        } else {
            // Mensagem padrão se nenhuma for salva
            whatsappMessage.value = "Olá {client}, sua assinatura está prestes a expirar. Por favor, renove para evitar a interrupção do serviço.\n\nDetalhes:\nUsuário: {username}\nSenha: {password}\nAplicativo: {application}\nServidor: {server}\nEndereço MAC: {macAddress}\nChave: {key}\nPreço: {price}\nNúmero de Telas: {screens}\nData de Vencimento: {dueDate}\nNúmero de WhatsApp: {whatsappNumber}";
        }
    } catch (error) {
        console.error('Erro ao carregar mensagem do WhatsApp:', error);
    }
}

/**
 * Carrega as configurações de notificação de vencimento do usuário.
 * @param {string} userId - O ID do usuário logado.
 */
async function loadNotificationSettings(userId) {
    const enableNotificationsCheckbox = document.getElementById('enableDueDateNotifications');
    if (!enableNotificationsCheckbox) return;

    try {
        const docRef = db.collection('users').doc(userId);
        const doc = await docRef.get();
        if (doc.exists && doc.data().hasOwnProperty('enableDueDateNotifications')) {
            enableNotificationsCheckbox.checked = doc.data().enableDueDateNotifications;
        } else {
            enableNotificationsCheckbox.checked = true; // Padrão: notificações ativadas
        }
    } catch (error) {
        console.error('Erro ao carregar configurações de notificação:', error);
    }
}

/**
 * Carrega as configurações de personalização de avisos de vencimento do usuário.
 * @param {string} userId - O ID do usuário logado.
 */
async function loadDueDateAlertSettings(userId) {
    const settings = {
        alertExpiredColor: document.getElementById('alertExpiredColor'),
        alertDueTomorrowColor: document.getElementById('alertDueTomorrowColor'),
        alertSoonYellowColor: document.getElementById('alertSoonYellowColor'),
        alertSoonYellowDays: document.getElementById('alertSoonYellowDays'),
        alertSoonBlueColor: document.getElementById('alertSoonBlueColor'),
        alertSoonBlueDays: document.getElementById('alertSoonBlueDays'),
        dueDateAlertsList: document.getElementById('dueDateAlertsList') // Para o dashboard
    };

    // Check if the elements exist before trying to access them
    const allElementsExist = Object.values(settings).every(el => el !== null);

    if (!allElementsExist) {
        // If on dashboard, load custom due date alerts list if the element exists
        if (settings.dueDateAlertsList) {
            loadCustomDueDateAlertsList(userId);
        }
        return; // Exit if elements are not found (e.g., not on the settings modal page)
    }

    try {
        const docRef = db.collection('users').doc(userId);
        const doc = await docRef.get();
        if (doc.exists && doc.data().dueDateAlerts) {
            const alerts = doc.data().dueDateAlerts;
            if (alerts.expiredColor) settings.alertExpiredColor.value = alerts.expiredColor;
            if (alerts.dueTomorrowColor) settings.alertDueTomorrowColor.value = alerts.dueTomorrowColor;
            if (alerts.soonYellowColor) settings.soonYellowColor.value = alerts.soonYellowColor;
            if (alerts.soonYellowDays !== undefined) settings.soonYellowDays.value = alerts.soonYellowDays;
            if (alerts.soonBlueColor) settings.soonBlueColor.value = alerts.soonBlueColor;
            if (alerts.soonBlueDays !== undefined) settings.soonBlueDays.value = alerts.soonBlueDays;
        } else {
            // Define default values if no settings are saved
            settings.alertExpiredColor.value = '#dc3545';
            settings.alertDueTomorrowColor.value = '#ff9800';
            settings.soonYellowColor.value = '#ffc107';
            settings.soonYellowDays.value = 3;
            settings.soonBlueColor.value = '#007bff';
            settings.soonBlueDays.value = 7;
        }
    } catch (error) {
        console.error('Erro ao carregar configurações de aviso de vencimento:', error);
    }

    // If on dashboard, load custom due date alerts list if the element exists
    if (settings.dueDateAlertsList) {
        loadCustomDueDateAlertsList(userId);
    }
}

/**
 * Carrega e exibe a lista de alertas de vencimento personalizados do usuário (para o dashboard).
 * @param {string} userId - O ID do usuário logado.
 */
async function loadCustomDueDateAlertsList(userId) {
    const dueDateAlertsList = document.getElementById('dueDateAlertsList');
    if (!dueDateAlertsList) return;
    dueDateAlertsList.innerHTML = '';

    try {
        // Busca alertas na subcoleção do usuário
        const snapshot = await db.collection('users').doc(userId).collection('dueDateAlerts').orderBy('days', 'asc').get();
        if (snapshot.empty) {
            dueDateAlertsList.innerHTML = '<p class="text-muted">Nenhum aviso personalizado adicionado ainda.</p>';
        } else {
            snapshot.forEach(doc => {
                const alert = doc.data();
                const item = document.createElement('div');
                item.className = 'item-card';
                item.innerHTML = `
                    <div>
                        <strong>${alert.days <= 0 ? 'Vencido' : `Vence em ${alert.days} dias`}</strong>
                        <div style="width: 20px; height: 20px; background-color: ${alert.color}; border-radius: 4px; display: inline-block; vertical-align: middle; margin-left: 10px;"></div>
                    </div>
                    <div class="item-actions">
                        <button class="edit-alert-btn" data-id="${doc.id}" data-days="${alert.days}" data-color="${alert.color}">
                            <i class="fas fa-edit"></i> Editar
                        </button>
                        <button class="delete-alert-btn" data-id="${doc.id}">
                            <i class="fas fa-trash"></i> Excluir
                        </button>
                    </div>
                `;
                dueDateAlertsList.appendChild(item);
            });

            document.querySelectorAll('.edit-alert-btn').forEach(btn => {
                btn.addEventListener('click', function() {
                    const id = this.dataset.id;
                    const days = this.dataset.days;
                    const color = this.dataset.color;
                    
                    document.getElementById('addEditDueDateAlertModalTitle').textContent = 'Editar Aviso de Vencimento';
                    document.getElementById('dueDateAlertId').value = id;
                    document.getElementById('alertDays').value = days;
                    document.getElementById('alertColor').value = color;
                    openModal('addEditDueDateAlertModal');
                });
            });

            document.querySelectorAll('.delete-alert-btn').forEach(btn => {
                btn.addEventListener('click', async function() { // Alterado para function() para usar 'this'
                    const id = this.dataset.id;
                    if (confirm('Tem certeza que deseja excluir este aviso?')) {
                        try {
                            await db.collection('users').doc(userId).collection('dueDateAlerts').doc(id).delete();
                            alert('Aviso excluído com sucesso!');
                            loadCustomDueDateAlertsList(userId); // Recarrega a lista
                        } catch (error) {
                            console.error('Erro ao excluir aviso:', error);
                            alert('Erro ao excluir aviso: ' + error.message);
                        }
                    }
                });
            });
        }
    } catch (error) {
        console.error('Erro ao carregar configurações de aviso de vencimento:', error);
        dueDateAlertsList.innerHTML = '<p class="error-message">Erro ao carregar avisos personalizados.</p>';
    }
}

/**
 * Carrega e exibe a lista de despesas para o usuário logado.
 * @param {string} userId - O ID do usuário logado.
 */
async function loadExpenses(userId) {
    const tableBody = document.getElementById('expensesTableBody');
    if (!tableBody) return;
    tableBody.innerHTML = '';

    try {
        const snapshot = await db.collection('expenses')
            .where('userId', '==', userId)
            .orderBy('date', 'desc')
            .orderBy('createdAt', 'desc') // Para ordenar por data e depois por criação
            .get();

        if (snapshot.empty) {
            const noExpensesRow = document.createElement('tr');
            noExpensesRow.innerHTML = `<td colspan="5" style="text-align: center; padding: 20px;">Nenhuma despesa registrada ainda.</td>`;
            tableBody.appendChild(noExpensesRow);
        } else {
            snapshot.forEach(doc => {
                const expense = doc.data();
                const row = document.createElement('tr');
                const formattedDate = new Date(expense.date + 'T00:00:00').toLocaleDateString('pt-BR');

                row.innerHTML = `
                    <td>${formattedDate}</td>
                    <td>${expense.description}</td>
                    <td>R$ ${expense.amount.toFixed(2).replace('.', ',')}</td>
                    <td>${expense.category}</td>
                    <td>
                        <button class="action-btn delete-expense" data-id="${doc.id}" title="Excluir Despesa">
                            <i class="fas fa-trash"></i>
                        </button>
                    </td>
                `;
                tableBody.appendChild(row);
            });

            // Adicionar event listeners para os botões "Excluir"
            tableBody.querySelectorAll('.delete-expense').forEach(btn => {
                btn.addEventListener('click', async function() {
                    const expenseId = this.dataset.id;
                    if (confirm('Tem certeza que deseja excluir esta despesa?')) {
                        try {
                            await db.collection('expenses').doc(expenseId).delete();
                            alert('Despesa excluída com sucesso!');
                            loadExpenses(userId); // Recarrega a lista
                            // Se estiver na página de finanças, atualiza os cards financeiros
                            if (window.location.pathname.includes('receita.html')) {
                                loadFinanceData(userId);
                            }
                        } catch (error) {
                            console.error('Erro ao excluir despesa:', error);
                            alert('Erro ao excluir despesa: ' + error.message);
                        }
                    }
                });
            });
        }
    } catch (error) {
        console.error('Erro ao carregar despesas:', error);
        tableBody.innerHTML = `<td colspan="5" style="text-align: center; padding: 20px; color: var(--light-error);">Erro ao carregar despesas: ${error.message}</td>`;
    }
}
