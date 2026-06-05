document.getElementById("btn-calcular").addEventListener("click", calcularCredito);
document.getElementById("btn-limpiar").addEventListener("click", limpiarFormulario);

let pdfHandlerAttached = false;
const LIMITE_MAXIMO = 1000000;

function calcularCredito() {
    let monto = parseFloat(document.getElementById("monto").value);
    let tasa = parseFloat(document.getElementById("tasa").value) / 100;
    let plazo = parseInt(document.getElementById("plazo").value);
    let comision = parseFloat(document.getElementById("comision").value) / 100;
    let iva = parseFloat(document.getElementById("iva").value) / 100;

    if (isNaN(monto) || monto <= 0) {
        alert("Ingrese un monto válido.");
        return;
    }
    
    if (monto > LIMITE_MAXIMO) {
        alert(`El monto solicitado de $${monto.toLocaleString('es-MX')} excede el límite máximo de crédito de $${LIMITE_MAXIMO.toLocaleString('es-MX')}.`);
        return;
    }
    
    if (isNaN(tasa) || tasa < 0) {
        alert("Tasa de interés válida.");
        return;
    }

    const montoComision = monto * comision;
    const totalFinanciar = monto + montoComision;
    const amortizacionCapital = totalFinanciar / plazo;
    const tasaMensual = tasa / 12;

    let saldo = totalFinanciar;
    let totalPagado = 0;

    const tbody = document.querySelector("#tabla-amortizacion tbody");
    tbody.innerHTML = "";

    for (let mes = 1; mes <= plazo; mes++) {
        let saldoInicial = saldo;
        let interes = saldo * tasaMensual;
        let ivaInteres = interes * iva;
        let pago = amortizacionCapital + interes + ivaInteres;
        saldo -= amortizacionCapital;
        if (saldo < 0) saldo = 0;
        
        totalPagado += pago;

        const row = tbody.insertRow();
        row.insertCell(0).innerText = mes;
        row.insertCell(1).innerText = `$${saldoInicial.toFixed(2)}`;
        row.insertCell(2).innerText = `$${amortizacionCapital.toFixed(2)}`;
        row.insertCell(3).innerText = `$${interes.toFixed(2)}`;
        row.insertCell(4).innerText = `$${ivaInteres.toFixed(2)}`;
        row.insertCell(5).innerText = `$${pago.toFixed(2)}`;
        row.insertCell(6).innerText = `$${Math.max(saldo, 0).toFixed(2)}`;
    }

    const pagoMensualPromedio = totalPagado / plazo;

    document.getElementById("totalFinanciar").textContent = totalFinanciar.toFixed(2);
    document.getElementById("totalPagado").textContent = totalPagado.toFixed(2);
    document.getElementById("pagoMensual").textContent = pagoMensualPromedio.toFixed(2);

    if (!pdfHandlerAttached) {
        const pdfBtn = document.getElementById("btn-pdf");
        const newPdfBtn = pdfBtn.cloneNode(true);
        pdfBtn.parentNode.replaceChild(newPdfBtn, pdfBtn);
        newPdfBtn.addEventListener("click", generarPDF);
        pdfHandlerAttached = true;
    } else {
        const btnPdf = document.getElementById("btn-pdf");
        if (btnPdf) {
            btnPdf.removeEventListener("click", generarPDF);
            btnPdf.addEventListener("click", generarPDF);
        }
    }
}

function limpiarFormulario() {
    document.getElementById("cliente").value = "";
    document.getElementById("monto").value = "";
    document.getElementById("comision").value = "2";
    document.getElementById("tasa").value = "22";
    document.getElementById("iva").value = "16";
    document.getElementById("plazo").value = "36";
    
    const tbody = document.querySelector("#tabla-amortizacion tbody");
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7">Genera una cotización para ver los resultados</td></tr>`;
    
    document.getElementById("totalFinanciar").textContent = "0.00";
    document.getElementById("totalPagado").textContent = "0.00";
    document.getElementById("pagoMensual").textContent = "0.00";
}

function generarPDF() {
    const tablaBody = document.querySelector("#tabla-amortizacion tbody");
    if (!tablaBody || tablaBody.rows.length === 0 || tablaBody.querySelector('.empty-row')) {
        alert("Primero calcule el crédito para generar el PDF.");
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });

    doc.setFontSize(18);
    doc.text("Cotización de Crédito Personal", 14, 15);
    doc.setFontSize(11);
    
    const cliente = document.getElementById("cliente").value || "No especificado";
    const monto = document.getElementById("monto").value || "0";
    const tasaSelect = document.getElementById("tasa");
    const tasaTexto = tasaSelect.options[tasaSelect.selectedIndex]?.text || tasaSelect.value + "%";
    const comisionSelect = document.getElementById("comision");
    const comisionTexto = comisionSelect.options[comisionSelect.selectedIndex]?.text || comisionSelect.value + "%";
    const ivaSelect = document.getElementById("iva");
    const ivaTexto = ivaSelect.options[ivaSelect.selectedIndex]?.text || ivaSelect.value + "%";
    const plazoSelect = document.getElementById("plazo");
    const plazoTexto = plazoSelect.options[plazoSelect.selectedIndex]?.text || plazoSelect.value + " meses";
    
    doc.text(`Cliente: ${cliente}`, 14, 25);
    doc.text(`Monto Solicitado: $${parseFloat(monto).toFixed(2)}`, 14, 32);
    doc.text(`Comisión por Apertura: ${comisionTexto}`, 14, 39);
    doc.text(`Tasa Anual: ${tasaTexto}`, 14, 46);
    doc.text(`Plazo: ${plazoTexto}`, 14, 53);
    doc.text(`IVA: ${ivaTexto}`, 14, 60);
    
    const totalFin = document.getElementById("totalFinanciar").innerText;
    const pagoMen = document.getElementById("pagoMensual").innerText;
    const totalPag = document.getElementById("totalPagado").innerText;
    
    doc.text(`Total a financiar: $${totalFin}`, 140, 25);
    doc.text(`Pago Mensual Promedio: $${pagoMen}`, 140, 32);
    doc.text(`Total Pagado: $${totalPag}`, 140, 39);
    
    doc.autoTable({
        html: "#tabla-amortizacion",
        startY: 68,
        styles: { fontSize: 7, cellPadding: 1.5 },
        headStyles: { fillColor: [139, 92, 246], textColor: 255, fontSize: 7 },
        alternateRowStyles: { fillColor: [250, 245, 255] },
        margin: { left: 10, right: 10 }
    });
    
    doc.save("Cotizacion_Credito.pdf");
}

const montoInput = document.getElementById("monto");
montoInput.addEventListener('input', function(e) {
    let val = this.value.replace(/[^0-9.]/g, '');
    if (val.split('.').length > 2) val = val.replace(/\.+$/, '');
    this.value = val;
    
    const montoActual = parseFloat(this.value);
    if (!isNaN(montoActual) && montoActual > LIMITE_MAXIMO) {
        this.style.borderColor = "#dc2626";
        this.style.backgroundColor = "#fef2f2";
        
        let advertencia = document.getElementById("advertencia-limite");
        if (!advertencia) {
            advertencia = document.createElement("small");
            advertencia.id = "advertencia-limite";
            advertencia.style.display = "block";
            advertencia.style.marginTop = "5px";
            advertencia.style.color = "#dc2626";
            advertencia.style.fontSize = "0.75rem";
            advertencia.style.fontWeight = "500";
            this.parentNode.appendChild(advertencia);
        }
        advertencia.innerHTML = `El monto máximo permitido es $${LIMITE_MAXIMO.toLocaleString('es-MX')}`;
    } else {
        this.style.borderColor = "#e9d5ff";
        this.style.backgroundColor = "#ffffff";
        const advertencia = document.getElementById("advertencia-limite");
        if (advertencia) {
            advertencia.remove();
        }
    }
});