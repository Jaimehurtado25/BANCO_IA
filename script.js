// Estado del chatbot
let isListening = false;
let recognition = null;
let currentFlow = null;
let contactData = {
    consent: false,
    name: '',
    phone: '',
    nameConfirmed: false,
    phoneConfirmed: false
};

// Patrones para detectar datos sensibles
const sensitivePatterns = [
    /\b\d{4}\s?\d{4}\s?\d{4}\s?\d{4}\b/, // Tarjetas de crédito
    /\b\d{6,8}\b.*pin|pin.*\b\d{6,8}\b/i, // PINs
    /\bcontraseña\b.*\b\d+\b|\b\d+\b.*\bcontraseña\b/i, // Contraseñas
    /\b\d{7,10}\b.*cédula|cédula.*\b\d{7,10}\b/i, // Cédulas completas
    /\bcvv\b.*\b\d{3,4}\b|\b\d{3,4}\b.*\bcvv\b/i, // CVV
];

// Inicialización
document.addEventListener('DOMContentLoaded', () => {
    initializeChatbot();
    setupEventListeners();
});

function initializeChatbot() {
    // Verificar soporte de APIs
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        showMessage('Tu navegador no soporta reconocimiento de voz. Por favor, usa Chrome o Edge.', 'bot');
        document.getElementById('startBtn').disabled = true;
    }

    // Inicializar reconocimiento de voz
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.lang = 'es-ES';
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript.toLowerCase();
            handleUserInput(transcript);
        };

        recognition.onerror = (event) => {
            console.error('Error en reconocimiento:', event.error);
            if (event.error === 'no-speech') {
                showMessage('No se detectó voz. Por favor, intenta de nuevo.', 'bot');
            } else if (event.error === 'audio-capture') {
                showMessage('No se pudo acceder al micrófono. Por favor, verifica los permisos.', 'bot');
            }
            stopListening();
        };

        recognition.onend = () => {
            if (isListening) {
                // Reiniciar si aún está en modo escucha
                setTimeout(() => {
                    if (isListening) {
                        recognition.start();
                    }
                }, 500);
            }
        };
    }
}

function setupEventListeners() {
    document.getElementById('startBtn').addEventListener('click', startSession);
    document.getElementById('stopBtn').addEventListener('click', stopSession);
    document.getElementById('sendBtn').addEventListener('click', sendTextMessage);
    document.getElementById('userInput').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            sendTextMessage();
        }
    });

    // Botones de opciones rápidas
    document.querySelectorAll('.option-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const option = e.target.getAttribute('data-option');
            handleOption(option);
        });
    });
}

function startSession() {
    currentFlow = null;
    contactData = {
        consent: false,
        name: '',
        phone: '',
        nameConfirmed: false,
        phoneConfirmed: false
    };

    document.getElementById('startBtn').disabled = true;
    document.getElementById('stopBtn').disabled = false;
    document.getElementById('userInput').disabled = false;
    document.getElementById('sendBtn').disabled = false;
    document.getElementById('quickOptions').style.display = 'block';
    document.getElementById('chatMessages').innerHTML = '';

    // Mensaje de bienvenida con voz
    const welcomeMessage = "Bienvenido al Banco Cucuta Express, en que te puedo ayudar";
    speakText(welcomeMessage);
    showMessage(welcomeMessage, 'bot');

    // Mostrar opciones
    setTimeout(() => {
        showOptions();
        startListening();
    }, 2000);
}

function stopSession() {
    stopListening();
    document.getElementById('startBtn').disabled = false;
    document.getElementById('stopBtn').disabled = true;
    document.getElementById('userInput').disabled = true;
    document.getElementById('sendBtn').disabled = true;
    document.getElementById('quickOptions').style.display = 'none';
    document.getElementById('statusText').textContent = 'Sesión finalizada';
    showMessage('Sesión finalizada. Gracias por usar Banco Cucuta Express.', 'bot');
}

function startListening() {
    if (!recognition) return;
    if (isListening) return;

    isListening = true;
    document.getElementById('micIndicator').style.display = 'inline';
    document.getElementById('statusText').textContent = 'Escuchando...';
    recognition.start();
}

function stopListening() {
    isListening = false;
    document.getElementById('micIndicator').style.display = 'none';
    document.getElementById('statusText').textContent = 'Listo';
    if (recognition) {
        recognition.stop();
    }
}

function speakText(text) {
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'es-ES';
        utterance.rate = 0.9;
        utterance.pitch = 1;
        speechSynthesis.speak(utterance);
    }
}

function showMessage(text, type) {
    const messagesContainer = document.getElementById('chatMessages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}-message`;
    messageDiv.innerHTML = `
        <div class="message-content">
            <p>${text}</p>
        </div>
    `;
    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

function showOptions() {
    const optionsText = `Opciones disponibles:
(A) Abrir cuenta
(B) Cerrar cuenta
(C) Abrir cuenta semilla
(D) Abrir CDT
(E) Retirarse del banco / baja de servicio
(F) Agendar cita
(G) Solicitar préstamo
(H) Hablar con un asesor

Di la letra o el nombre de la opción que deseas.`;
    showMessage(optionsText, 'bot');
    speakText('Puedes elegir una opción diciendo la letra o el nombre de la opción.');
}

function sendTextMessage() {
    const input = document.getElementById('userInput');
    const text = input.value.trim();
    if (text) {
        showMessage(text, 'user');
        input.value = '';
        handleUserInput(text.toLowerCase());
    }
}

function handleUserInput(input) {
    showMessage(input, 'user');
    stopListening();

    // Verificar datos sensibles
    if (containsSensitiveData(input)) {
        handleSensitiveData();
        return;
    }

    // Procesar según el flujo actual
    if (currentFlow === 'contact') {
        handleContactFlow(input);
        return;
    }

    // Detectar opciones
    const option = detectOption(input);
    if (option) {
        handleOption(option);
    } else {
        handleFallback(input);
    }
}

function containsSensitiveData(input) {
    return sensitivePatterns.some(pattern => pattern.test(input));
}

function handleSensitiveData() {
    const rejectionMessage = "Por razones de seguridad, no puedo procesar información sensible como contraseñas, PINs, números completos de tarjetas o cédulas. Por favor, contacta con un asesor para estas consultas.";
    showMessage(rejectionMessage, 'bot');
    speakText(rejectionMessage);
    setTimeout(() => {
        showOptions();
        startListening();
    }, 3000);
}

function detectOption(input) {
    if (input.includes('abrir cuenta') && !input.includes('semilla') && !input.includes('cdt')) return 'A';
    if (input.includes('cerrar cuenta')) return 'B';
    if (input.includes('cuenta semilla')) return 'C';
    if (input.includes('cdt') || input.includes('certificado')) return 'D';
    if (input.includes('retirarse') || input.includes('baja') || input.includes('dar de baja')) return 'E';
    if (input.includes('agendar') || input.includes('cita')) return 'F';
    if (input.includes('préstamo') || input.includes('prestamo')) return 'G';
    if (input.includes('asesor') || input.includes('contacto') || input.includes('hablar con')) return 'H';
    if (input.trim() === 'a' || input.trim() === 'abrir cuenta') return 'A';
    if (input.trim() === 'b' || input.trim() === 'cerrar cuenta') return 'B';
    if (input.trim() === 'c' || input.trim() === 'cuenta semilla') return 'C';
    if (input.trim() === 'd' || input.trim() === 'cdt') return 'D';
    if (input.trim() === 'e' || input.trim() === 'retirarse') return 'E';
    if (input.trim() === 'f' || input.trim() === 'agendar') return 'F';
    if (input.trim() === 'g' || input.trim() === 'prestamo') return 'G';
    if (input.trim() === 'h' || input.trim() === 'asesor') return 'H';
    return null;
}

function handleOption(option) {
    currentFlow = null;
    stopListening();

    switch (option) {
        case 'A':
            handleAbrirCuenta();
            break;
        case 'B':
            handleCerrarCuenta();
            break;
        case 'C':
            handleCuentaSemilla();
            break;
        case 'D':
            handleCDT();
            break;
        case 'E':
            handleBajaServicio();
            break;
        case 'F':
            handleAgendarCita();
            break;
        case 'G':
            handlePrestamo();
            break;
        case 'H':
            handleAsesor();
            break;
    }
}

function handleAbrirCuenta() {
    const message = `Para abrir una cuenta en Banco Cucuta Express, sigue estos pasos:

📋 Documentos requeridos:
• Documento de identidad (cédula)
• Comprobante de ingresos o actividad económica
• Referencias comerciales o personales

📱 Canal recomendado:
• App móvil: Proceso rápido, 10-15 minutos
• Oficina: Atención personalizada, 30-45 minutos

⏱️ Tiempo aproximado:
• Apertura en app: 24-48 horas para activación
• Apertura en oficina: Activación inmediata

¿Deseas agendar una cita en oficina o prefieres hacerlo por la app?`;
    
    showMessage(message, 'bot');
    speakText(message);
    setTimeout(() => startListening(), 5000);
}

function handleCerrarCuenta() {
    const message = `Para cerrar tu cuenta en Banco Cucuta Express:

📋 Documentos requeridos:
• Documento de identidad
• Tarjeta de débito (si aplica)
• Estado de cuenta actualizado

📱 Canal recomendado:
• Oficina: Proceso presencial obligatorio
• Llamada telefónica: Para cuentas sin saldo pendiente

⏱️ Tiempo aproximado:
• Cierre en oficina: 30-60 minutos
• Procesamiento: 5-7 días hábiles

⚠️ Importante: Asegúrate de tener saldo cero y haber cancelado todos los productos asociados.

¿Deseas agendar una cita para cerrar tu cuenta?`;
    
    showMessage(message, 'bot');
    speakText(message);
    setTimeout(() => startListening(), 6000);
}

function handleCuentaSemilla() {
    const message = `Para abrir una cuenta semilla:

📋 Documentos requeridos:
• Documento de identidad
• Registro de actividad económica (opcional)

📱 Canal recomendado:
• App móvil: Proceso simplificado, 5-10 minutos
• Oficina: Asesoramiento personalizado

⏱️ Tiempo aproximado:
• Apertura: Inmediata en app
• Activación: 2-4 horas

💡 La cuenta semilla es ideal para comenzar a usar servicios bancarios básicos.

¿Deseas más información o proceder con la apertura?`;
    
    showMessage(message, 'bot');
    speakText(message);
    setTimeout(() => startListening(), 5000);
}

function handleCDT() {
    const message = `Para abrir un CDT (Certificado de Depósito a Término):

📋 Documentos requeridos:
• Documento de identidad
• Comprobante de ingresos
• Información de cuenta de origen

📱 Canal recomendado:
• App móvil: Para montos menores a $50 millones
• Oficina: Para montos mayores o asesoría personalizada

⏱️ Tiempo aproximado:
• Apertura en app: 15-20 minutos
• Apertura en oficina: 30-45 minutos
• Activación: Inmediata

💰 Plazos disponibles: 30, 60, 90, 180, 360 días

¿Deseas conocer las tasas de interés actuales o agendar una cita?`;
    
    showMessage(message, 'bot');
    speakText(message);
    setTimeout(() => startListening(), 6000);
}

function handleBajaServicio() {
    const message = `Para retirarte del banco o dar de baja el servicio:

📋 Proceso requerido:
• Cancelar todos los productos activos
• Cerrar cuentas bancarias
• Pagar saldos pendientes
• Entregar tarjetas y chequeras

📱 Canal recomendado:
• Oficina: Proceso presencial obligatorio
• Llamada telefónica: Inicio del proceso

⏱️ Tiempo aproximado:
• Proceso completo: 7-15 días hábiles
• Cita en oficina: 60-90 minutos

⚠️ Importante: Este proceso requiere la presencia del titular en oficina.

¿Deseas agendar una cita para iniciar el proceso de baja?`;
    
    showMessage(message, 'bot');
    speakText(message);
    setTimeout(() => startListening(), 6000);
}

function handleAgendarCita() {
    const message = `Para agendar una cita en Banco Cucuta Express:

📱 Canales disponibles:
• App móvil: Disponibilidad en tiempo real
• Línea telefónica: 01-8000-XXX-XXX
• Oficina: Agendamiento presencial

⏱️ Tiempo de espera:
• Cita disponible: Próximos 2-3 días hábiles
• Urgencia: Contacta directamente la oficina

¿Deseas que un asesor te contacte para agendar la cita?`;
    
    showMessage(message, 'bot');
    speakText(message);
    setTimeout(() => {
        showMessage('Si deseas que un asesor te contacte, elige la opción (H) Hablar con un asesor.', 'bot');
        startListening();
    }, 5000);
}

function handlePrestamo() {
    const message = `Para solicitar un préstamo en Banco Cucuta Express:

📋 Documentos requeridos:
• Documento de identidad
• Comprobante de ingresos (últimos 3 meses)
• Referencias comerciales y personales
• Certificado laboral o extracto bancario

📱 Canal recomendado:
• Oficina: Asesoría personalizada y evaluación
• App móvil: Pre-evaluación y consulta de estado

⏱️ Tiempo aproximado:
• Evaluación: 3-5 días hábiles
• Aprobación y desembolso: 7-10 días hábiles

💰 Montos: Desde $1.000.000 hasta $50.000.000

¿Deseas agendar una cita con un asesor para evaluación?`;
    
    showMessage(message, 'bot');
    speakText(message);
    setTimeout(() => startListening(), 6000);
}

function handleAsesor() {
    currentFlow = 'contact';
    const message = `Para que un asesor se ponga en contacto contigo, necesito algunos datos:

🔒 Tus datos están protegidos y solo se usarán para que un asesor te contacte.

¿Autorizas que guarde tu nombre y teléfono para que un asesor te contacte? Responde "sí" o "no".`;
    
    showMessage(message, 'bot');
    speakText(message);
    startListening();
}

function handleContactFlow(input) {
    // Paso 1: Solicitar consentimiento
    if (!contactData.consent) {
        if (input.includes('sí') || input.includes('si') || input.includes('yes') || input.includes('acepto') || input.includes('autorizo')) {
            contactData.consent = true;
            const message = `Gracias por tu autorización. Por favor, dime tu nombre completo.`;
            showMessage(message, 'bot');
            speakText(message);
            startListening();
        } else if (input.includes('no') || input.includes('negativo')) {
            const message = `Entendido. Sin tu autorización no puedo tomar tus datos. Si cambias de opinión, puedes volver a solicitar hablar con un asesor.`;
            showMessage(message, 'bot');
            speakText(message);
            currentFlow = null;
            setTimeout(() => {
                showOptions();
                startListening();
            }, 3000);
        } else {
            const message = `Por favor, responde "sí" si autorizas que guarde tus datos, o "no" si no autorizas.`;
            showMessage(message, 'bot');
            speakText(message);
            startListening();
        }
        return;
    }

    // Paso 2: Solicitar nombre
    if (!contactData.nameConfirmed) {
        if (!contactData.name) {
            // Extraer nombre (eliminar palabras comunes)
            const name = input.trim().replace(/\b(mi nombre es|me llamo|soy|es)\b/gi, '').trim();
            if (name.length > 2) {
                contactData.name = name;
                const message = `¿Confirmas que tu nombre es "${contactData.name}"? Responde "sí" para confirmar o "no" para corregirlo.`;
                showMessage(message, 'bot');
                speakText(message);
                startListening();
            } else {
                const message = `Por favor, dime tu nombre completo.`;
                showMessage(message, 'bot');
                speakText(message);
                startListening();
            }
        } else {
            // Confirmar nombre
            if (input.includes('sí') || input.includes('si') || input.includes('correcto') || input.includes('si es')) {
                contactData.nameConfirmed = true;
                const message = `Perfecto. Ahora necesito tu número de teléfono. Por favor, dímelo dígito por dígito o completo.`;
                showMessage(message, 'bot');
                speakText(message);
                startListening();
            } else if (input.includes('no') || input.includes('incorrecto') || input.includes('corregir')) {
                contactData.name = '';
                const message = `Por favor, dime tu nombre correcto.`;
                showMessage(message, 'bot');
                speakText(message);
                startListening();
            } else {
                // Asumir que es corrección del nombre
                contactData.name = input.trim();
                const message = `¿Confirmas que tu nombre es "${contactData.name}"?`;
                showMessage(message, 'bot');
                speakText(message);
                startListening();
            }
        }
        return;
    }

    // Paso 3: Solicitar teléfono
    if (!contactData.phoneConfirmed) {
        if (!contactData.phone) {
            // Extraer números del teléfono
            const phoneMatch = input.match(/\d+/g);
            if (phoneMatch) {
                contactData.phone = phoneMatch.join('');
                if (contactData.phone.length >= 7 && contactData.phone.length <= 15) {
                    const message = `¿Confirmas que tu teléfono es "${contactData.phone}"? Responde "sí" para confirmar o "no" para corregirlo.`;
                    showMessage(message, 'bot');
                    speakText(message);
                    startListening();
                } else {
                    const message = `El número de teléfono parece incorrecto. Por favor, dímelo nuevamente.`;
                    showMessage(message, 'bot');
                    speakText(message);
                    contactData.phone = '';
                    startListening();
                }
            } else {
                const message = `Por favor, dime tu número de teléfono.`;
                showMessage(message, 'bot');
                speakText(message);
                startListening();
            }
        } else {
            // Confirmar teléfono
            if (input.includes('sí') || input.includes('si') || input.includes('correcto')) {
                contactData.phoneConfirmed = true;
                // Registrar contacto
                registerContact();
            } else if (input.includes('no') || input.includes('incorrecto') || input.includes('corregir')) {
                contactData.phone = '';
                const message = `Por favor, dime tu número de teléfono correcto.`;
                showMessage(message, 'bot');
                speakText(message);
                startListening();
            } else {
                // Asumir que es corrección del teléfono
                const phoneMatch = input.match(/\d+/g);
                if (phoneMatch) {
                    contactData.phone = phoneMatch.join('');
                    const message = `¿Confirmas que tu teléfono es "${contactData.phone}"?`;
                    showMessage(message, 'bot');
                    speakText(message);
                    startListening();
                } else {
                    const message = `Por favor, dime tu número de teléfono.`;
                    showMessage(message, 'bot');
                    speakText(message);
                    startListening();
                }
            }
        }
        return;
    }
}

function registerContact() {
    // Simular registro (en producción, aquí se enviaría a un servidor)
    const referenceNumber = 'REF-' + Date.now().toString().slice(-8);
    const message = `✅ Registro completado exitosamente.

📋 Datos registrados:
• Nombre: ${contactData.name}
• Teléfono: ${contactData.phone}
• Número de referencia: ${referenceNumber}

Un asesor se pondrá en contacto contigo en las próximas 24 horas hábiles.

¿Hay algo más en lo que pueda ayudarte?`;
    
    showMessage(message, 'bot');
    speakText('Registro completado exitosamente. Un asesor se pondrá en contacto contigo en las próximas 24 horas hábiles.');
    
    // Resetear flujo
    currentFlow = null;
    contactData = {
        consent: false,
        name: '',
        phone: '',
        nameConfirmed: false,
        phoneConfirmed: false
    };
    
    setTimeout(() => {
        showOptions();
        startListening();
    }, 5000);
}

function handleFallback(input) {
    const message = `Lo siento, no pude entender tu solicitud. Voy a informar a un asesor humano para que te devuelva la llamada y pueda ayudarte mejor.

Mientras tanto, puedes intentar con una de las opciones disponibles:
• Di la letra de la opción (A, B, C, D, E, F, G, H)
• O di el nombre de la opción que necesitas

¿Deseas que un asesor te contacte? Di "sí" para iniciar el proceso de contacto.`;
    
    showMessage(message, 'bot');
    speakText(message);
    setTimeout(() => startListening(), 5000);
}
