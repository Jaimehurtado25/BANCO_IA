// Menú hamburguesa
const hamburger = document.querySelector('.hamburger');
const navMenu = document.querySelector('.nav-menu');

hamburger.addEventListener('click', () => {
    navMenu.classList.toggle('active');
});

// Cerrar menú al hacer click en un enlace
document.querySelectorAll('.nav-menu a').forEach(link => {
    link.addEventListener('click', () => {
        navMenu.classList.remove('active');
    });
});

// Calculadora de préstamos
const amountSlider = document.getElementById('amount');
const monthsSlider = document.getElementById('months');
const amountValue = document.getElementById('amountValue');
const monthsValue = document.getElementById('monthsValue');
const monthlyPayment = document.getElementById('monthlyPayment');

function formatCurrency(value) {
    return new Intl.NumberFormat('es-ES', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0
    }).format(value);
}

function calculateLoan() {
    const amount = parseFloat(amountSlider.value);
    const months = parseFloat(monthsSlider.value);
    const interestRate = 0.055 / 12; // 5.5% anual dividido en mensual
    
    // Fórmula de préstamo: M = P * [r(1+r)^n] / [(1+r)^n - 1]
    const payment = amount * (interestRate * Math.pow(1 + interestRate, months)) / 
                    (Math.pow(1 + interestRate, months) - 1);
    
    amountValue.textContent = formatCurrency(amount);
    monthsValue.textContent = `${months} meses`;
    monthlyPayment.textContent = formatCurrency(payment);
}

amountSlider.addEventListener('input', calculateLoan);
monthsSlider.addEventListener('input', calculateLoan);

// Inicializar calculadora
calculateLoan();

// Animación de scroll suave
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Formulario de contacto
const contactForm = document.querySelector('.contact-form');

contactForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    // Simulación de envío
    const button = contactForm.querySelector('button');
    const originalText = button.textContent;
    
    button.textContent = 'Enviando...';
    button.disabled = true;
    
    setTimeout(() => {
        button.textContent = '✓ Mensaje enviado';
        button.style.background = 'var(--accent-color)';
        
        setTimeout(() => {
            button.textContent = originalText;
            button.disabled = false;
            button.style.background = '';
            contactForm.reset();
        }, 2000);
    }, 1500);
});

// Animación de aparición al hacer scroll
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
        }
    });
}, observerOptions);

// Aplicar animación a las tarjetas
document.querySelectorAll('.service-card, .product-card').forEach(card => {
    card.style.opacity = '0';
    card.style.transform = 'translateY(20px)';
    card.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
    observer.observe(card);
});
