document.addEventListener('DOMContentLoaded', () => {

    // URLs de la API
    const API_BASE_URL = 'https://spring-boot-apirest-production.up.railway.app/api';
    const RESUMEN_URL = `${API_BASE_URL}/atm/resumen`;
    const RETIRO_URL = `${API_BASE_URL}/atm/cashout`;

    // Elementos del DOM
    const resumenBody = document.getElementById('resumen-cajero-body');
    const resumenFooter = document.getElementById('resumen-cajero-footer');
    const resumenError = document.getElementById('resumen-error');
    const retiroForm = document.getElementById('retiro-form');
    const cantidadInput = document.getElementById('cantidad');
    const retiroMensaje = document.getElementById('retiro-mensaje'); // Usaremos este div para mostrar el desglose

    // --- Tu función de notificaciones ---
    function showNotification(message, isSuccess = true) {
        const notification = document.createElement('div');
        notification.className = 'toast-notification';
        notification.style.position = 'fixed';
        notification.style.bottom = '20px';
        notification.style.right = '20px';
        notification.style.color = 'white';
        notification.style.padding = '15px';
        notification.style.borderRadius = '8px';
        notification.style.boxShadow = '0 4px 8px rgba(0,0,0,0.2)';
        notification.style.zIndex = '1050';
        notification.style.opacity = '0';
        notification.style.transition = 'opacity 0.3s ease-in-out, transform 0.3s ease-in-out';
        notification.style.transform = 'translateY(20px)';
        
        if (isSuccess) {
            notification.style.backgroundColor = '#198754';
            notification.innerHTML = `<strong>¡Éxito!</strong><br>${message}`;
        } else {
            notification.style.backgroundColor = '#dc3545';
            notification.innerHTML = `<strong>¡Error!</strong><br>${message}`;
        }

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.opacity = '1';
            notification.style.transform = 'translateY(0)';
        }, 10);

        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateY(20px)';
            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }, 5000);
    }

    const formatearMoneda = (numero) => {
        if (numero === null || isNaN(numero)) return '';
        return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(numero);
    };

    const cargarResumen = async () => {
        resumenBody.innerHTML = '<tr><td colspan="3" class="text-center">Cargando...</td></tr>';
        resumenFooter.innerHTML = '';
        resumenError.classList.add('d-none');

        try {
            const response = await fetch(RESUMEN_URL);
            if (!response.ok) throw new Error(`El servidor respondió con el estado: ${response.status}`);
            const data = await response.json();
            
            resumenBody.innerHTML = '';

            let totalRow = null;
            const denominaciones = data.filter(item => {
                if (item.descripcionDenominacion && item.descripcionDenominacion.toLowerCase() === 'total') {
                    totalRow = item;
                    return false;
                }
                return true;
            });

            denominaciones.forEach(item => {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td>${item.descripcionDenominacion}</td>
                    <td>${formatearMoneda(item.valorMonetario)}</td>
                    <td>${item.cantidadDisponible}</td>
                `;
                resumenBody.appendChild(row);
            });

            if (totalRow) {
                const row = document.createElement('tr');
                row.innerHTML = `
                    <td colspan="2" class="text-end">Total Disponible:</td>
                    <td>${formatearMoneda(totalRow.valorMonetario)}</td>
                `;
                resumenFooter.appendChild(row);
            }

        } catch (error) {
            resumenBody.innerHTML = '';
            resumenError.textContent = `No se pudo conectar a la API. Detalle: ${error.message}`;
            resumenError.classList.remove('d-none');
        }
    };

    retiroForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        retiroMensaje.innerHTML = ''; // Limpiar mensajes anteriores

        try {
            const response = await fetch(RETIRO_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ cantidad: parseFloat(cantidadInput.value) })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'Ocurrió un error desconocido.');
            }

            // --- CAMBIO IMPORTANTE AQUÍ ---
            // 1. Mostrar la notificación de éxito
            showNotification('El retiro se completó correctamente.', true);

            // 2. Construir y mostrar el desglose del retiro en la página
            let desgloseHtml = result.desglose.map(item => 
                `<li>${item.cantidad} x ${item.descripcion} de ${formatearMoneda(item.denominacion)}</li>`
            ).join('');

            retiroMensaje.innerHTML = `
                <div class="alert alert-success">
                    <h5>${result.mensaje}</h5>
                    <ul>${desgloseHtml}</ul>
                </div>
            `;
            
            // 3. Limpiar y actualizar
            retiroForm.reset();
            cargarResumen();

        } catch (error) {
            showNotification(error.message, false);
            retiroMensaje.innerHTML = `
                <div class="alert alert-danger">
                    <strong>Error en el retiro:</strong> ${error.message}
                </div>
            `;
        }
    });

    cargarResumen();
});
