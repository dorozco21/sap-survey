// Survey Script - Interactive Functionality

// EmailJS Configuration - REEMPLAZA CON TUS CREDENCIALES
const EMAILJS_CONFIG = {
    serviceID: 'YOUR_SERVICE_ID',        // Tu Service ID de EmailJS
    templateID: 'YOUR_TEMPLATE_ID',     // Tu Template ID de EmailJS
    publicKey: 'YOUR_PUBLIC_KEY'         // Tu Public Key de EmailJS
};

// Email destination (where to send the survey results)
const EMAIL_DESTINATION = 'survey-results@empresa.com'; // Cambia por el email donde quieres recibir las respuestas

// Google Sheets Configuration - REEMPLAZA CON TU URL DE GOOGLE APPS SCRIPT
// Obtén esta URL después de desplegar el script de Google Apps Script
const GOOGLE_SHEETS_WEB_APP_URL = 'https://script.google.com/a/macros/deacerousa.com/s/AKfycbwufNwcixLycoBsjMuK-4HgfmY37zCme59rpVeLkb-ptmNIzFDIW1MGDgoc6ZcdXqSu/exec'; // Ejemplo: 'https://script.google.com/macros/s/AKfycby.../exec'

// Section management
const sections = [
    'user-info', 'mm', 'pp', 'sd', 'fico', 'qm', 'wm', 'pm', 'mes', 'general'
];

let currentSectionIndex = 0;
let selectedModules = [];

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    // Initialize EmailJS
    if (typeof emailjs !== 'undefined') {
        emailjs.init(EMAILJS_CONFIG.publicKey);
    }
    
    loadProgress();
    setupEventListeners();
    updateProgress();
    checkModuleSections();
});

// Setup event listeners
function setupEventListeners() {
    // Module selection
    const moduleCheckboxes = document.querySelectorAll('input[name="modulos"]');
    moduleCheckboxes.forEach(cb => {
        cb.addEventListener('change', function() {
            checkModuleSections();
            updateProgress();
        });
    });

    // Navigation buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const sectionId = this.getAttribute('data-section');
            goToSection(sectionId);
        });
    });

    // Form submission
    document.getElementById('surveyForm').addEventListener('submit', handleSubmit);

    // Auto-save on change
    const form = document.getElementById('surveyForm');
    form.addEventListener('change', function() {
        saveProgress();
    });

    // Pain point checkboxes
    document.querySelectorAll('input[type="checkbox"][name$="_pp"]').forEach(cb => {
        cb.addEventListener('change', function() {
            updatePainPointDetails(this);
        });
    });
}

// Check which modules are selected and show/hide sections
function checkModuleSections() {
    selectedModules = Array.from(document.querySelectorAll('input[name="modulos"]:checked'))
        .map(cb => cb.value);
    
    const moduleSections = document.querySelectorAll('.module-section');
    moduleSections.forEach(section => {
        const module = section.getAttribute('data-module');
        if (selectedModules.includes(module)) {
            section.style.display = 'block';
        } else {
            section.style.display = 'none';
        }
    });

    // Update navigation buttons
    updateNavigationButtons();
}

// Change section
function changeSection(direction) {
    const visibleSections = getVisibleSections();
    
    if (direction > 0) {
        // Validate current section
        if (!validateCurrentSection()) {
            return;
        }
        
        if (currentSectionIndex < visibleSections.length - 1) {
            currentSectionIndex++;
        }
    } else {
        if (currentSectionIndex > 0) {
            currentSectionIndex--;
        }
    }

    showSection(visibleSections[currentSectionIndex]);
    updateProgress();
}

// Go to specific section
function goToSection(sectionId) {
    const visibleSections = getVisibleSections();
    const index = visibleSections.indexOf(sectionId);
    if (index !== -1) {
        currentSectionIndex = index;
        showSection(sectionId);
        updateProgress();
    }
}

// Get visible sections based on selected modules
function getVisibleSections() {
    const visible = ['user-info'];
    
    selectedModules.forEach(module => {
        const sectionMap = {
            'MM': 'mm',
            'PP': 'pp',
            'SD': 'sd',
            'FI/CO': 'fico',
            'QM': 'qm',
            'WM': 'wm',
            'PM': 'pm',
            'MES': 'mes'
        };
        if (sectionMap[module]) {
            visible.push(sectionMap[module]);
        }
    });
    
    visible.push('general');
    return visible;
}

// Show specific section
function showSection(sectionId) {
    // Hide all sections
    document.querySelectorAll('.survey-section').forEach(section => {
        section.classList.remove('active');
    });

    // Show selected section
    const section = document.getElementById(sectionId);
    if (section) {
        section.classList.add('active');
        section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    // Update navigation buttons
    updateNavigationButtons();
    updateSectionNav();
}

// Update navigation buttons
function updateNavigationButtons() {
    const visibleSections = getVisibleSections();
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const submitBtn = document.getElementById('submitBtn');

    prevBtn.disabled = currentSectionIndex === 0;
    
    if (currentSectionIndex === visibleSections.length - 1) {
        nextBtn.style.display = 'none';
        submitBtn.style.display = 'inline-block';
    } else {
        nextBtn.style.display = 'inline-block';
        submitBtn.style.display = 'none';
    }
}

// Update section navigation
function updateSectionNav() {
    const visibleSections = getVisibleSections();
    document.querySelectorAll('.nav-btn').forEach(btn => {
        const sectionId = btn.getAttribute('data-section');
        if (visibleSections.includes(sectionId)) {
            btn.style.display = 'inline-block';
            if (sectionId === visibleSections[currentSectionIndex]) {
                btn.classList.add('active');
            } else {
                btn.classList.remove('active');
            }
        } else {
            btn.style.display = 'none';
        }
    });
}

// Update progress bar
function updateProgress() {
    const visibleSections = getVisibleSections();
    const totalSections = visibleSections.length;
    const completedSections = countCompletedSections();
    const progress = (completedSections / totalSections) * 100;

    document.getElementById('progressFill').style.width = progress + '%';
    document.getElementById('currentSection').textContent = completedSections;
    document.getElementById('totalSections').textContent = totalSections;
}

// Count completed sections
function countCompletedSections() {
    let count = 0;
    const visibleSections = getVisibleSections();
    
    visibleSections.forEach(sectionId => {
        if (isSectionCompleted(sectionId)) {
            count++;
        }
    });
    
    return count;
}

// Check if section is completed
function isSectionCompleted(sectionId) {
    const section = document.getElementById(sectionId);
    if (!section) return false;

    const requiredFields = section.querySelectorAll('[required]');
    let allFilled = true;

    requiredFields.forEach(field => {
        if (field.type === 'checkbox') {
            const group = document.querySelectorAll(`input[name="${field.name}"]`);
            const checked = Array.from(group).some(cb => cb.checked);
            if (!checked && field.required) {
                allFilled = false;
            }
        } else if (field.type === 'radio') {
            const group = document.querySelectorAll(`input[name="${field.name}"]`);
            const checked = Array.from(group).some(radio => radio.checked);
            if (!checked && field.required) {
                allFilled = false;
            }
        } else if (!field.value && field.required) {
            allFilled = false;
        }
    });

    return allFilled;
}

// Validate current section
function validateCurrentSection() {
    const visibleSections = getVisibleSections();
    const currentSectionId = visibleSections[currentSectionIndex];
    const section = document.getElementById(currentSectionId);
    
    if (!section) return true;

    const requiredFields = section.querySelectorAll('[required]');
    let isValid = true;

    requiredFields.forEach(field => {
        let fieldValid = false;

        if (field.type === 'checkbox') {
            const group = document.querySelectorAll(`input[name="${field.name}"]`);
            fieldValid = Array.from(group).some(cb => cb.checked);
        } else if (field.type === 'radio') {
            const group = document.querySelectorAll(`input[name="${field.name}"]`);
            fieldValid = Array.from(group).some(radio => radio.checked);
        } else {
            fieldValid = field.value.trim() !== '';
        }

        if (!fieldValid) {
            isValid = false;
            field.closest('.form-group')?.classList.add('error');
        } else {
            field.closest('.form-group')?.classList.remove('error');
        }
    });

    if (!isValid) {
        alert('Por favor completa todos los campos requeridos antes de continuar.');
    }

    return isValid;
}

// Save progress to localStorage
function saveProgress() {
    const formData = new FormData(document.getElementById('surveyForm'));
    const data = {};
    
    // Get all form values
    formData.forEach((value, key) => {
        if (data[key]) {
            if (Array.isArray(data[key])) {
                data[key].push(value);
            } else {
                data[key] = [data[key], value];
            }
        } else {
            data[key] = value;
        }
    });

    // Get checkboxes
    document.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        if (cb.checked) {
            const name = cb.name;
            if (!data[name]) {
                data[name] = [];
            }
            if (!Array.isArray(data[name])) {
                data[name] = [data[name]];
            }
            if (!data[name].includes(cb.value)) {
                data[name].push(cb.value);
            }
        }
    });

    // Get radio buttons
    document.querySelectorAll('input[type="radio"]:checked').forEach(radio => {
        data[radio.name] = radio.value;
    });

    // Save to localStorage
    localStorage.setItem('sapSurveyProgress', JSON.stringify({
        data: data,
        currentSection: currentSectionIndex,
        selectedModules: selectedModules,
        timestamp: new Date().toISOString()
    }));

    // Show save confirmation
    showSaveConfirmation();
}

// Load progress from localStorage
function loadProgress() {
    const saved = localStorage.getItem('sapSurveyProgress');
    if (!saved) return;

    try {
        const progress = JSON.parse(saved);
        
        // Restore form data
        Object.keys(progress.data).forEach(key => {
            const value = progress.data[key];
            const fields = document.querySelectorAll(`[name="${key}"]`);
            
            fields.forEach(field => {
                if (field.type === 'checkbox' || field.type === 'radio') {
                    if (Array.isArray(value)) {
                        field.checked = value.includes(field.value);
                    } else {
                        field.checked = field.value === value;
                    }
                } else {
                    if (Array.isArray(value)) {
                        field.value = value[0] || '';
                    } else {
                        field.value = value || '';
                    }
                }
            });
        });

        // Restore section
        if (progress.currentSection !== undefined) {
            currentSectionIndex = progress.currentSection;
        }

        // Restore selected modules
        if (progress.selectedModules) {
            selectedModules = progress.selectedModules;
            progress.selectedModules.forEach(module => {
                const checkbox = document.querySelector(`input[name="modulos"][value="${module}"]`);
                if (checkbox) checkbox.checked = true;
            });
        }

        // Show current section
        const visibleSections = getVisibleSections();
        if (visibleSections[currentSectionIndex]) {
            showSection(visibleSections[currentSectionIndex]);
        }

        updateProgress();
    } catch (e) {
        console.error('Error loading progress:', e);
    }
}

// Show save confirmation
function showSaveConfirmation() {
    const saveBtn = document.getElementById('saveBtn');
    const originalText = saveBtn.textContent;
    saveBtn.textContent = '✓ Guardado';
    saveBtn.style.background = '#28a745';
    
    setTimeout(() => {
        saveBtn.textContent = originalText;
        saveBtn.style.background = '';
    }, 2000);
}

// Update pain point details
function updatePainPointDetails(checkbox) {
    const module = checkbox.closest('.module-section')?.getAttribute('data-module');
    if (!module) return;

    const detailsDiv = checkbox.closest('.module-section')?.querySelector('.pain-point-details');
    if (!detailsDiv) return;

    const selectedPPs = Array.from(
        checkbox.closest('.module-section')?.querySelectorAll(`input[type="checkbox"][name*="_pp"]:checked`) || []
    ).map(cb => cb.value);

    if (selectedPPs.length > 0) {
        detailsDiv.style.display = 'block';
        const contentDiv = detailsDiv.querySelector('#pain-point-details_content') || 
                          detailsDiv.querySelector('.pain-point-details-content');
        
        if (contentDiv) {
            contentDiv.innerHTML = selectedPPs.map(pp => `
                <div class="pain-point-item">
                    <label>${pp}</label>
                    <select name="pp_${module}_${pp.replace(/\s+/g, '_')}_freq">
                        <option value="">Frecuencia...</option>
                        <option value="Diario">Diario</option>
                        <option value="Semanal">Semanal</option>
                        <option value="Mensual">Mensual</option>
                        <option value="Rara vez">Rara vez</option>
                    </select>
                    <select name="pp_${module}_${pp.replace(/\s+/g, '_')}_impact" style="margin-top: 8px;">
                        <option value="">Impacto tiempo...</option>
                        <option value="<30min"><30 minutos</option>
                        <option value="30min-2hr">30 min - 2 horas</option>
                        <option value="2-4hr">2-4 horas</option>
                        <option value=">4hr">>4 horas</option>
                    </select>
                    <select name="pp_${module}_${pp.replace(/\s+/g, '_')}_workaround" style="margin-top: 8px;">
                        <option value="">Workaround...</option>
                        <option value="Sí Manual">Sí, manual</option>
                        <option value="Sí Auto">Sí, automático</option>
                        <option value="No">No existe</option>
                        <option value="No sé">No sé</option>
                    </select>
                </div>
            `).join('');
        }
    } else {
        detailsDiv.style.display = 'none';
    }
}

// Handle form submission
async function handleSubmit(e) {
    e.preventDefault();
    
    if (!validateCurrentSection()) {
        return;
    }

    // Show loading overlay
    document.getElementById('loadingOverlay').style.display = 'flex';
    
    // Collect all form data
    const formData = collectFormData();
    
    // Store final data
    window.surveyData = formData;
    
    // Send data to Google Sheets (if configured)
    let googleSheetsSuccess = false;
    if (GOOGLE_SHEETS_WEB_APP_URL && GOOGLE_SHEETS_WEB_APP_URL !== '') {
        try {
            await sendDataToGoogleSheets(formData);
            googleSheetsSuccess = true;
            console.log('Data saved to Google Sheets successfully');
        } catch (error) {
            console.warn('Google Sheets submission failed:', error);
            // Continue even if Google Sheets fails
        }
    }
    
    // Send email with survey results
    let emailSuccess = false;
    try {
        await sendEmailWithResults(formData);
        emailSuccess = true;
    } catch (error) {
        console.warn('Email submission failed:', error);
        // Continue even if email fails
    }
    
    // Hide loading overlay
    document.getElementById('loadingOverlay').style.display = 'none';
    
    // Show success message
    document.getElementById('surveyForm').style.display = 'none';
    document.getElementById('successMessage').style.display = 'block';
    const successText = document.getElementById('successText');
    
    // Build success message based on what succeeded
    let successMessages = [];
    if (googleSheetsSuccess) {
        successMessages.push('✅ Tus respuestas han sido guardadas en Google Sheets');
    }
    if (emailSuccess) {
        successMessages.push('✅ Se ha enviado un correo con todas tus respuestas');
    }
    if (successMessages.length === 0) {
        successMessages.push('✅ Tus respuestas han sido guardadas localmente');
    }
    
    if (successText) {
        successText.textContent = '¡Gracias por completar la encuesta!\n\n' + successMessages.join('\n');
    }
    
    // Show status
    const emailStatus = document.getElementById('emailStatus');
    if (emailStatus) {
        if (googleSheetsSuccess && emailSuccess) {
            emailStatus.style.display = 'block';
            emailStatus.style.background = '#d4edda';
            emailStatus.style.color = '#155724';
            emailStatus.style.border = '1px solid #c3e6cb';
            emailStatus.innerHTML = '✅ <strong>Todo guardado exitosamente</strong><br>' +
                '• Datos guardados en Google Sheets<br>' +
                '• Correo enviado a: ' + (formData.userInfo.emailDestinatario || 'el email configurado');
        } else if (googleSheetsSuccess) {
            emailStatus.style.display = 'block';
            emailStatus.style.background = '#d1ecf1';
            emailStatus.style.color = '#0c5460';
            emailStatus.style.border = '1px solid #bee5eb';
            emailStatus.innerHTML = '✅ <strong>Datos guardados en Google Sheets</strong><br>' +
                '⚠️ Hubo un problema al enviar el correo, pero los datos están guardados.';
        } else if (emailSuccess) {
            emailStatus.style.display = 'block';
            emailStatus.style.background = '#d4edda';
            emailStatus.style.color = '#155724';
            emailStatus.style.border = '1px solid #c3e6cb';
            emailStatus.innerHTML = '✅ <strong>Correo enviado exitosamente</strong><br>Se ha enviado un correo a: ' + (formData.userInfo.emailDestinatario || 'el email configurado');
        }
    }
    
    // Clear progress
    localStorage.removeItem('sapSurveyProgress');
}

// Collect all form data
function collectFormData() {
    const data = {
        timestamp: new Date().toISOString(),
        userInfo: {},
        modules: {},
        general: {}
    };

    // User info
    const userFields = ['nombre', 'employeeId', 'emailDestinatario', 'departamento', 'planta', 'turno', 
                       'rol', 'experienciaSAP', 'anosEmpresa', 'frecuenciaUso', 'idioma'];
    userFields.forEach(field => {
        const element = document.querySelector(`[name="${field}"]`);
        if (element) {
            if (element.type === 'checkbox') {
                data.userInfo[field] = Array.from(document.querySelectorAll(`[name="${field}"]:checked`))
                    .map(cb => cb.value);
            } else {
                data.userInfo[field] = element.value;
            }
        }
    });
    
    // Get selected modules
    const modulosCheckboxes = document.querySelectorAll('input[name="modulos"]:checked');
    data.userInfo.modulos = Array.from(modulosCheckboxes).map(cb => cb.value);

    // Modules
    selectedModules.forEach(module => {
        data.modules[module] = {};
        const moduleSection = document.querySelector(`[data-module="${module}"]`);
        if (moduleSection) {
            // Get all inputs in module section
            const inputs = moduleSection.querySelectorAll('input, select, textarea');
            inputs.forEach(input => {
                if (input.type === 'checkbox' && input.checked) {
                    if (!data.modules[module][input.name]) {
                        data.modules[module][input.name] = [];
                    }
                    data.modules[module][input.name].push(input.value);
                } else if (input.type === 'radio' && input.checked) {
                    data.modules[module][input.name] = input.value;
                } else if (input.value && input.type !== 'checkbox' && input.type !== 'radio') {
                    data.modules[module][input.name] = input.value;
                }
            });
        }
    });

    // General questions
    const generalFields = ['satisfaccion', 'training', 'tiempo_perdido', 'performance_sistema', 
                          'nps', 'mejora_prioritaria', 'comentarios'];
    generalFields.forEach(field => {
        const element = document.querySelector(`[name="${field}"]`);
        if (element) {
            data.general[field] = element.value;
        }
    });

    return data;
}

// Download data as JSON
function downloadData() {
    if (!window.surveyData) {
        alert('No hay datos para descargar');
        return;
    }

    const dataStr = JSON.stringify(window.surveyData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sap_survey_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
}

// Download data as CSV
function downloadCSV() {
    if (!window.surveyData) {
        alert('No hay datos para descargar');
        return;
    }

    // Convert to flat structure for CSV
    const csvRows = [];
    const data = window.surveyData;

    // Header row
    const headers = ['Timestamp', 'Employee ID', 'Nombre', 'Departamento', 'Planta', 'Turno', 
                    'Rol', 'Experiencia SAP', 'Años Empresa', 'Módulos', 'Frecuencia Uso',
                    'Satisfacción', 'Training', 'Tiempo Perdido', 'Performance Sistema', 'NPS'];
    csvRows.push(headers.join(','));

    // Data row
    const row = [
        data.timestamp,
        data.userInfo.employeeId || '',
        data.userInfo.nombre || '',
        data.userInfo.departamento || '',
        data.userInfo.planta || '',
        data.userInfo.turno || '',
        data.userInfo.rol || '',
        data.userInfo.experienciaSAP || '',
        data.userInfo.anosEmpresa || '',
        data.userInfo.modulos?.join(';') || '',
        data.userInfo.frecuenciaUso || '',
        data.general.satisfaccion || '',
        data.general.training || '',
        data.general.tiempo_perdido || '',
        data.general.performance_sistema || '',
        data.general.nps || ''
    ];
    csvRows.push(row.map(cell => `"${cell}"`).join(','));

    // Create CSV
    const csvContent = csvRows.join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sap_survey_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
}

// Format survey data as HTML email
function formatSurveyDataAsHTML(data) {
    let html = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
                .container { max-width: 800px; margin: 0 auto; padding: 20px; }
                h1 { color: #667eea; border-bottom: 3px solid #667eea; padding-bottom: 10px; }
                h2 { color: #764ba2; margin-top: 30px; }
                h3 { color: #555; margin-top: 20px; }
                .section { background: #f8f9fa; padding: 15px; margin: 15px 0; border-radius: 6px; border-left: 4px solid #667eea; }
                .field { margin: 10px 0; }
                .field-label { font-weight: bold; color: #555; }
                .field-value { color: #333; margin-left: 10px; }
                .module-section { background: #e9ecef; padding: 15px; margin: 15px 0; border-radius: 6px; }
                .rating { display: inline-block; padding: 5px 10px; background: #667eea; color: white; border-radius: 4px; font-weight: bold; }
                .rating-1 { background: #dc3545; }
                .rating-2 { background: #fd7e14; }
                .rating-3 { background: #ffc107; }
                .rating-4 { background: #28a745; }
                .rating-5 { background: #20c997; }
                .pain-point { background: #fff3cd; padding: 10px; margin: 5px 0; border-radius: 4px; border-left: 3px solid #ffc107; }
                table { width: 100%; border-collapse: collapse; margin: 15px 0; }
                th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
                th { background: #667eea; color: white; }
                .footer { margin-top: 40px; padding-top: 20px; border-top: 2px solid #e9ecef; color: #666; font-size: 0.9em; }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>Encuesta SAP S/4HANA - Respuestas</h1>
                <p><strong>Fecha:</strong> ${new Date(data.timestamp).toLocaleString('es-ES')}</p>
                
                <div class="section">
                    <h2>Información del Usuario</h2>
                    <div class="field"><span class="field-label">Nombre:</span> <span class="field-value">${data.userInfo.nombre || 'No proporcionado'}</span></div>
                    <div class="field"><span class="field-label">Employee ID:</span> <span class="field-value">${data.userInfo.employeeId || ''}</span></div>
                    <div class="field"><span class="field-label">Email:</span> <span class="field-value">${data.userInfo.email || ''}</span></div>
                    <div class="field"><span class="field-label">Departamento:</span> <span class="field-value">${data.userInfo.departamento || ''}</span></div>
                    <div class="field"><span class="field-label">Planta:</span> <span class="field-value">${data.userInfo.planta || ''}</span></div>
                    <div class="field"><span class="field-label">Turno:</span> <span class="field-value">${data.userInfo.turno || ''}</span></div>
                    <div class="field"><span class="field-label">Rol:</span> <span class="field-value">${data.userInfo.rol || ''}</span></div>
                    <div class="field"><span class="field-label">Experiencia SAP:</span> <span class="field-value">${data.userInfo.experienciaSAP || ''}</span></div>
                    <div class="field"><span class="field-label">Años en Empresa:</span> <span class="field-value">${data.userInfo.anosEmpresa || ''}</span></div>
                    <div class="field"><span class="field-label">Módulos Usados:</span> <span class="field-value">${Array.isArray(data.userInfo.modulos) ? data.userInfo.modulos.join(', ') : data.userInfo.modulos || ''}</span></div>
                    <div class="field"><span class="field-label">Frecuencia de Uso:</span> <span class="field-value">${data.userInfo.frecuenciaUso || ''}</span></div>
                </div>
    `;

    // Add module sections
    Object.keys(data.modules).forEach(module => {
        html += `
            <div class="module-section">
                <h2>Módulo: ${module}</h2>
        `;

        const moduleData = data.modules[module];
        
        // Performance scores
        const performanceFields = Object.keys(moduleData).filter(key => 
            key.includes('_') && !key.includes('_pp') && !key.includes('info') && !key.includes('pp_')
        );
        
        if (performanceFields.length > 0) {
            html += `<h3>Performance de Sub-actividades</h3><table><tr><th>Sub-actividad</th><th>Score</th></tr>`;
            performanceFields.forEach(field => {
                const score = moduleData[field];
                const activityName = field.replace(module.toLowerCase() + '_', '').replace(/_/g, ' ').toUpperCase();
                html += `<tr><td>${activityName}</td><td><span class="rating rating-${score}">${score}/5</span></td></tr>`;
            });
            html += `</table>`;
        }

        // Information availability
        const infoFields = Object.keys(moduleData).filter(key => key.includes('info'));
        if (infoFields.length > 0) {
            html += `<h3>Disponibilidad de Información</h3>`;
            infoFields.forEach(field => {
                const value = moduleData[field];
                const fieldName = field.replace('info_', '').replace(/_/g, ' ');
                html += `<div class="field"><span class="field-label">${fieldName}:</span> <span class="field-value">${value || 'No respondido'}</span></div>`;
            });
        }

        // Pain points
        const painPoints = moduleData[`${module.toLowerCase()}_pp`] || [];
        if (Array.isArray(painPoints) && painPoints.length > 0) {
            html += `<h3>Pain Points Identificados</h3>`;
            painPoints.forEach(pp => {
                html += `<div class="pain-point"><strong>${pp}</strong></div>`;
            });
        }

        html += `</div>`;
    });

    // General questions
    html += `
                <div class="section">
                    <h2>Preguntas Generales</h2>
                    <div class="field"><span class="field-label">Satisfacción General:</span> <span class="field-value"><span class="rating rating-${data.general.satisfaccion || 'N/A'}">${data.general.satisfaccion || 'N/A'}/5</span></span></div>
                    <div class="field"><span class="field-label">Training Suficiente:</span> <span class="field-value">${data.general.training || 'No respondido'}</span></div>
                    <div class="field"><span class="field-label">Tiempo Perdido Diario:</span> <span class="field-value">${data.general.tiempo_perdido || 'No respondido'}</span></div>
                    <div class="field"><span class="field-label">Performance del Sistema:</span> <span class="field-value"><span class="rating rating-${data.general.performance_sistema || 'N/A'}">${data.general.performance_sistema || 'N/A'}/5</span></span></div>
                    <div class="field"><span class="field-label">NPS Score:</span> <span class="field-value"><span class="rating rating-${data.general.nps || 'N/A'}">${data.general.nps || 'N/A'}/5</span></span></div>
    `;

    if (data.general.mejora_prioritaria) {
        html += `<div class="field"><span class="field-label">Mejora Prioritaria:</span> <span class="field-value">${data.general.mejora_prioritaria}</span></div>`;
    }

    if (data.general.comentarios) {
        html += `<div class="field"><span class="field-label">Comentarios Adicionales:</span> <span class="field-value">${data.general.comentarios}</span></div>`;
    }

    html += `
                </div>
                
                <div class="footer">
                    <p>Este es un correo automático generado desde la Encuesta SAP S/4HANA.</p>
                    <p>Fecha de generación: ${new Date().toLocaleString('es-ES')}</p>
                </div>
            </div>
        </body>
        </html>
    `;

    return html;
}

// Send email with survey results
async function sendEmailWithResults(data) {
    // Check if EmailJS is available
    if (typeof emailjs === 'undefined') {
        throw new Error('EmailJS no está cargado. Por favor, verifica la configuración.');
    }

    // Format data as HTML
    const htmlContent = formatSurveyDataAsHTML(data);
    
    // Format data as plain text (fallback)
    const textContent = formatSurveyDataAsText(data);

    // Get recipient email
    const recipientEmail = data.userInfo.emailDestinatario || EMAIL_DESTINATION;
    
    // Prepare email parameters
    const emailParams = {
        to_email: recipientEmail,
        to_name: data.userInfo.nombre || data.userInfo.employeeId || 'Usuario',
        from_name: 'Sistema de Encuestas SAP',
        subject: `Encuesta SAP S/4HANA - Respuestas de ${data.userInfo.employeeId || 'Usuario'}`,
        message_html: htmlContent,
        message_text: textContent,
        reply_to: data.userInfo.emailDestinatario || '',
        // Additional data for template
        employee_id: data.userInfo.employeeId || '',
        department: data.userInfo.departamento || '',
        timestamp: new Date(data.timestamp).toLocaleString('es-ES'),
        // JSON data for backup
        json_data: JSON.stringify(data, null, 2),
        // Raw data as formatted text
        raw_data: JSON.stringify(data, null, 2)
    };

    // Initialize EmailJS if needed
    if (EMAILJS_CONFIG.publicKey && EMAILJS_CONFIG.publicKey !== 'YOUR_PUBLIC_KEY') {
        try {
            emailjs.init(EMAILJS_CONFIG.publicKey);
        } catch (e) {
            console.warn('EmailJS already initialized or error:', e);
        }
    }

    // Send email using EmailJS
    try {
        // Check if configuration is set
        if (EMAILJS_CONFIG.serviceID === 'YOUR_SERVICE_ID' || 
            EMAILJS_CONFIG.templateID === 'YOUR_TEMPLATE_ID' ||
            EMAILJS_CONFIG.publicKey === 'YOUR_PUBLIC_KEY') {
            throw new Error('EmailJS no está configurado. Por favor, configura tus credenciales en survey-script.js. Ver EMAILJS_SETUP.md para instrucciones.');
        }
        
        const response = await emailjs.send(
            EMAILJS_CONFIG.serviceID,
            EMAILJS_CONFIG.templateID,
            emailParams
        );
        
        console.log('Email sent successfully:', response);
        return response;
    } catch (error) {
        console.error('EmailJS error:', error);
        throw new Error(`Error al enviar correo: ${error.text || error.message}`);
    }
}

// Format survey data as plain text (fallback)
function formatSurveyDataAsText(data) {
    let text = `ENCUESTA SAP S/4HANA - RESPUESTAS\n`;
    text += `=====================================\n\n`;
    text += `Fecha: ${new Date(data.timestamp).toLocaleString('es-ES')}\n\n`;
    
    text += `INFORMACIÓN DEL USUARIO\n`;
    text += `----------------------\n`;
    text += `Nombre: ${data.userInfo.nombre || 'No proporcionado'}\n`;
    text += `Employee ID: ${data.userInfo.employeeId || ''}\n`;
    text += `Email: ${data.userInfo.email || ''}\n`;
    text += `Departamento: ${data.userInfo.departamento || ''}\n`;
    text += `Planta: ${data.userInfo.planta || ''}\n`;
    text += `Turno: ${data.userInfo.turno || ''}\n`;
    text += `Rol: ${data.userInfo.rol || ''}\n`;
    text += `Experiencia SAP: ${data.userInfo.experienciaSAP || ''}\n`;
    text += `Módulos: ${Array.isArray(data.userInfo.modulos) ? data.userInfo.modulos.join(', ') : ''}\n\n`;
    
    Object.keys(data.modules).forEach(module => {
        text += `MÓDULO: ${module}\n`;
        text += `${'='.repeat(20)}\n`;
        const moduleData = data.modules[module];
        Object.keys(moduleData).forEach(key => {
            text += `${key}: ${moduleData[key]}\n`;
        });
        text += `\n`;
    });
    
    text += `PREGUNTAS GENERALES\n`;
    text += `------------------\n`;
    text += `Satisfacción: ${data.general.satisfaccion || 'N/A'}/5\n`;
    text += `Training: ${data.general.training || ''}\n`;
    text += `Tiempo Perdido: ${data.general.tiempo_perdido || ''}\n`;
    text += `Performance Sistema: ${data.general.performance_sistema || 'N/A'}/5\n`;
    text += `NPS: ${data.general.nps || 'N/A'}/5\n`;
    
    if (data.general.mejora_prioritaria) {
        text += `Mejora Prioritaria: ${data.general.mejora_prioritaria}\n`;
    }
    
    if (data.general.comentarios) {
        text += `Comentarios: ${data.general.comentarios}\n`;
    }
    
    return text;
}

// Send data to Google Sheets via Google Apps Script Web App
async function sendDataToGoogleSheets(data) {
    if (!GOOGLE_SHEETS_WEB_APP_URL || GOOGLE_SHEETS_WEB_APP_URL === '') {
        throw new Error('Google Sheets URL no está configurada. Por favor, configura GOOGLE_SHEETS_WEB_APP_URL en survey-script.js');
    }
    
    try {
        const response = await fetch(GOOGLE_SHEETS_WEB_APP_URL, {
            method: 'POST',
            mode: 'no-cors', // Google Apps Script requires no-cors
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(data)
        });
        
        // With no-cors, we can't read the response, but we assume success
        // The Google Apps Script will handle the data
        console.log('Data sent to Google Sheets');
        return { success: true };
    } catch (error) {
        console.error('Error sending to Google Sheets:', error);
        throw error;
    }
}

// Send data to server (optional - alternative method)
function sendDataToServer(data) {
    fetch('/api/survey/submit', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(result => {
        console.log('Success:', result);
    })
    .catch(error => {
        console.error('Error:', error);
    });
}

