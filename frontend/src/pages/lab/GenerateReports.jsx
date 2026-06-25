import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { FileText, Printer, Eye, Download, ClipboardList } from 'lucide-react';

const GenerateReports = () => {
  // ------------------------------
  // 1. Test categories – no defaults, placeholders only
  // ------------------------------
  const testCategories = {
    Hematology: {
      name: 'Hematology (Blood Tests)',
      fields: [
        { label: 'Hemoglobin (Hb)', name: 'hemoglobin', type: 'text', placeholder: 'e.g., 14.2 g/dL' },
        { label: 'RBC Count', name: 'rbc', type: 'text', placeholder: 'e.g., 4.8 M/µL' },
        { label: 'WBC Count', name: 'wbc', type: 'text', placeholder: 'e.g., 7,500 /µL' },
        { label: 'Platelet Count', name: 'platelets', type: 'text', placeholder: 'e.g., 250,000 /µL' },
        { label: 'ESR', name: 'esr', type: 'text', placeholder: 'e.g., 12 mm/hr' },
        { label: 'Blood Group', name: 'bloodGroup', type: 'text', placeholder: 'e.g., O Positive' },
      ],
      normalRange: 'Hemoglobin: 13.5-17.5 g/dL (M), 12.0-15.5 g/dL (F) | Platelets: 150,000-450,000 /µL',
    },
    Biochemistry: {
      name: 'Biochemistry',
      fields: [
        { label: 'Blood Sugar (Fasting)', name: 'bloodSugarFasting', type: 'text', placeholder: 'e.g., 92 mg/dL' },
        { label: 'HbA1c', name: 'hba1c', type: 'text', placeholder: 'e.g., 5.6%' },
        { label: 'Liver Function (ALT)', name: 'alt', type: 'text', placeholder: 'e.g., 28 U/L' },
        { label: 'Kidney Function (Creatinine)', name: 'creatinine', type: 'text', placeholder: 'e.g., 0.9 mg/dL' },
        { label: 'Lipid Profile (Cholesterol)', name: 'cholesterol', type: 'text', placeholder: 'e.g., 180 mg/dL' },
        { label: 'Uric Acid', name: 'uricAcid', type: 'text', placeholder: 'e.g., 5.2 mg/dL' },
      ],
      normalRange: 'Glucose: 70-99 mg/dL | Creatinine: 0.6-1.2 mg/dL | Cholesterol: <200 mg/dL',
    },
    Microbiology: {
      name: 'Microbiology',
      fields: [
        { label: 'Specimen Type', name: 'specimen', type: 'text', placeholder: 'e.g., Blood, Urine, Sputum' },
        { label: 'Organism Isolated', name: 'organism', type: 'text', placeholder: 'e.g., E. coli, S. aureus' },
        { label: 'Antibiotic Sensitivity', name: 'sensitivity', type: 'textarea', rows: 3, placeholder: 'e.g., Ciprofloxacin: Sensitive' },
      ],
      normalRange: 'No pathogenic organism isolated',
    },
    'Serology & Immunology': {
      name: 'Serology & Immunology',
      fields: [
        { label: 'HIV Test', name: 'hiv', type: 'text', placeholder: 'Non-reactive / Reactive' },
        { label: 'HBsAg (Hepatitis B)', name: 'hbsag', type: 'text', placeholder: 'Negative / Positive' },
        { label: 'HCV Antibody', name: 'hcv', type: 'text', placeholder: 'Non-reactive' },
        { label: 'Dengue NS1 Antigen', name: 'dengue', type: 'text', placeholder: 'Negative / Positive' },
        { label: 'CRP (Quantitative)', name: 'crp', type: 'text', placeholder: 'e.g., 3.2 mg/L' },
      ],
      normalRange: 'All markers negative/non-reactive; CRP < 5 mg/L',
    },
    'Clinical Pathology': {
      name: 'Clinical Pathology',
      fields: [
        { label: 'Urine Routine (Color)', name: 'urineColor', type: 'text', placeholder: 'Yellow, clear' },
        { label: 'Urine pH', name: 'urinePh', type: 'text', placeholder: '5.5 - 6.5' },
        { label: 'Urine Protein', name: 'urineProtein', type: 'text', placeholder: 'Negative / Trace / +' },
        { label: 'Stool Occult Blood', name: 'stoolBlood', type: 'text', placeholder: 'Negative' },
      ],
      normalRange: 'Color: Yellow; pH: 5.5-6.5; Protein: Negative; Blood: Negative',
    },
    Endocrinology: {
      name: 'Endocrinology',
      fields: [
        { label: 'TSH', name: 'tsh', type: 'text', placeholder: '0.5 - 4.5 µIU/mL' },
        { label: 'T3', name: 't3', type: 'text', placeholder: '80-200 ng/dL' },
        { label: 'T4', name: 't4', type: 'text', placeholder: '5-12 µg/dL' },
        { label: 'Vitamin D (25-OH)', name: 'vitaminD', type: 'text', placeholder: '30-100 ng/mL' },
        { label: 'Vitamin B12', name: 'b12', type: 'text', placeholder: '200-900 pg/mL' },
      ],
      normalRange: 'TSH: 0.5-4.5; T3: 80-200; T4: 5-12; Vitamin D: 30-100 ng/mL',
    },
    'Molecular Diagnostics': {
      name: 'Molecular Diagnostics (PCR/DNA)',
      fields: [
        { label: 'Test Type', name: 'pcrType', type: 'text', placeholder: 'e.g., COVID-19 RT-PCR, HPV DNA' },
        { label: 'Result', name: 'pcrResult', type: 'text', placeholder: 'Detected / Not Detected' },
        { label: 'Cycle Threshold (Ct)', name: 'ctValue', type: 'text', placeholder: 'e.g., 32.5' },
      ],
      normalRange: 'Not Detected / Negative',
    },
    'Histopathology & Cytology': {
      name: 'Histopathology & Cytology',
      fields: [
        { label: 'Specimen/Site', name: 'biopsySite', type: 'text', placeholder: 'e.g., Breast, Lymph node' },
        { label: 'Microscopic Description', name: 'microDesc', type: 'textarea', rows: 3, placeholder: 'Histopathological findings' },
        { label: 'Diagnosis/Impression', name: 'pathDiag', type: 'text', placeholder: 'e.g., Fibroadenoma' },
      ],
      normalRange: 'No atypical cells / Benign',
    },
    'X-Ray': {
      name: 'X-Ray / Radiology',
      fields: [
        { label: 'Body Part Examined', name: 'xrayPart', type: 'text', placeholder: 'e.g., Chest, Right Wrist' },
        { label: 'View', name: 'xrayView', type: 'text', placeholder: 'PA, AP, Lateral' },
        { label: 'Findings', name: 'xrayFindings', type: 'textarea', rows: 3, placeholder: 'Radiological findings' },
        { label: 'Impression', name: 'xrayImpression', type: 'text', placeholder: 'Conclusion' },
        { label: 'Comparison (if any)', name: 'xrayComparison', type: 'text', placeholder: 'Prior study date' },
      ],
      normalRange: 'No acute cardiopulmonary abnormality',
    },
  };

  // ------------------------------
  // 2. State – no default category, all fields empty
  // ------------------------------
  const [selectedCategory, setSelectedCategory] = useState('');
  const [commonData, setCommonData] = useState({
    patientName: '',
    testDate: new Date().toISOString().split('T')[0],
    technicianName: '',
    remarks: '',
  });
  const [dynamicData, setDynamicData] = useState({});

  // When category changes, reset dynamic data with empty strings
  const handleCategoryChange = (category) => {
    setSelectedCategory(category);
    if (category && testCategories[category]) {
      const fields = testCategories[category].fields;
      const newDynamicData = {};
      fields.forEach(field => {
        newDynamicData[field.name] = '';
      });
      setDynamicData(newDynamicData);
    } else {
      setDynamicData({});
    }
  };

  const handleCommonChange = (e) => {
    setCommonData({ ...commonData, [e.target.name]: e.target.value });
  };

  const handleDynamicChange = (e) => {
    setDynamicData({ ...dynamicData, [e.target.name]: e.target.value });
  };

  // ------------------------------
  // 3. Professional Print/PDF HTML – no emojis, clean medical style
  // ------------------------------
  const getPrintHTML = () => {
    const currentDate = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    const categoryConfig = selectedCategory ? testCategories[selectedCategory] : null;
    if (!categoryConfig) return '<html><body>No category selected</body></html>';

    const categoryName = categoryConfig.name;
    const fields = categoryConfig.fields;
    const normalRange = categoryConfig.normalRange;

    const fieldsHTML = fields.map(field => `
      <div class="test-parameter">
        <div class="parameter-label">${field.label}</div>
        <div class="parameter-value">${dynamicData[field.name] || '—'}</div>
      </div>
    `).join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <title>MEDILEX Lab Report - ${commonData.patientName || 'Patient'}</title>
        <meta charset="UTF-8">
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          body {
            font-family: 'Inter', 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif;
            background: #f0f4f8;
            padding: 2rem;
            display: flex;
            justify-content: center;
            align-items: center;
            min-height: 100vh;
          }
          .report {
            max-width: 1000px;
            width: 100%;
            background: white;
            border-radius: 20px;
            box-shadow: 0 20px 35px -10px rgba(0, 0, 0, 0.1);
            overflow: hidden;
          }
          .report-header {
            background: #077cae;
            padding: 2rem;
            color: white;
            text-align: center;
          }
          .report-header h1 {
            font-size: 2.2rem;
            font-weight: 700;
            letter-spacing: -0.5px;
            margin-bottom: 0.25rem;
          }
          .report-header p {
            font-size: 0.9rem;
            opacity: 0.9;
            letter-spacing: 1px;
          }
          .report-body {
            padding: 2rem;
          }
          .patient-info {
            background: #f8fafc;
            border-radius: 12px;
            padding: 1.2rem 1.5rem;
            margin-bottom: 2rem;
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 1rem;
            border: 1px solid #e2e8f0;
          }
          .info-item {
            display: flex;
            flex-direction: column;
          }
          .info-label {
            font-size: 0.7rem;
            text-transform: uppercase;
            font-weight: 600;
            color: #077cae;
            letter-spacing: 0.5px;
          }
          .info-value {
            font-size: 1rem;
            font-weight: 500;
            color: #1e293b;
            margin-top: 0.2rem;
          }
          .section-title {
            font-size: 1.3rem;
            font-weight: 600;
            color: #0f172a;
            margin: 1.5rem 0 1rem 0;
            padding-bottom: 0.5rem;
            border-bottom: 3px solid #077cae;
            display: inline-block;
          }
          .test-parameters {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
            gap: 1rem;
            margin: 1.5rem 0;
          }
          .test-parameter {
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            padding: 0.8rem 1rem;
          }
          .parameter-label {
            font-size: 0.75rem;
            font-weight: 600;
            text-transform: uppercase;
            color: #077cae;
            letter-spacing: 0.5px;
          }
          .parameter-value {
            font-size: 1rem;
            font-weight: 500;
            color: #1e293b;
            margin-top: 0.3rem;
            word-break: break-word;
          }
          .normal-range-box {
            background: #f1f5f9;
            border-left: 4px solid #077cae;
            padding: 1rem;
            border-radius: 8px;
            margin: 1rem 0;
            font-size: 0.85rem;
            color: #334155;
          }
          .remarks-box {
            background: #fef9e3;
            border-left: 4px solid #d97706;
            padding: 1rem;
            border-radius: 8px;
            margin: 1rem 0;
            font-size: 0.85rem;
            color: #334155;
          }
          .footer {
            margin-top: 2rem;
            padding-top: 1rem;
            text-align: right;
            font-size: 0.7rem;
            color: #94a3b8;
            border-top: 1px solid #e2e8f0;
          }
          @media print {
            body {
              background: white;
              padding: 0;
            }
            .report {
              box-shadow: none;
              border-radius: 0;
            }
            .report-header {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          }
        </style>
      </head>
      <body>
        <div class="report">
          <div class="report-header">
            <h1>MEDILEX LABORATORY</h1>
            <p>Medico-Legal Diagnostic Report</p>
          </div>
          <div class="report-body">
            <div class="patient-info">
              <div class="info-item"><span class="info-label">Patient Name</span><span class="info-value">${commonData.patientName || '—'}</span></div>
              <div class="info-item"><span class="info-label">Test Date</span><span class="info-value">${commonData.testDate || '—'}</span></div>
              <div class="info-item"><span class="info-label">Test Category</span><span class="info-value">${categoryName}</span></div>
              <div class="info-item"><span class="info-label">Technician</span><span class="info-value">${commonData.technicianName || '—'}</span></div>
            </div>

            <div class="section-title">Test Results</div>
            <div class="test-parameters">
              ${fieldsHTML}
            </div>

            <div class="normal-range-box">
              <strong>Reference Range / Normal Values</strong><br>${normalRange}
            </div>

            ${commonData.remarks ? `
              <div class="remarks-box">
                <strong>Remarks / Clinical Notes</strong><br>${commonData.remarks.replace(/\n/g, '<br>')}
              </div>
            ` : ''}

            <div class="footer">
              Report generated on ${currentDate} | This is a computer-generated report
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  const handlePrint = () => {
    if (!selectedCategory) {
      alert('Please select a test category first.');
      return;
    }
    const printContent = getPrintHTML();
    const printWindow = window.open('', '_blank');
    if (printWindow) {
      printWindow.document.write(printContent);
      printWindow.document.close();
      printWindow.focus();
      printWindow.print();
    } else {
      alert('Please allow pop-ups to print the report.');
    }
  };

  const handleGeneratePDF = () => {
    handlePrint(); // Uses "Save as PDF" option in print dialog
  };

  // ------------------------------
  // 4. Professional Live Preview – consistent, no emojis
  // ------------------------------
  const getPreviewContent = () => {
    if (!selectedCategory) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center text-gray-400">
          <ClipboardList className="h-12 w-12 mb-3 opacity-50" />
          <p>Select a test category from the dropdown</p>
          <p className="text-xs mt-2">The report preview will appear here</p>
        </div>
      );
    }

    const categoryConfig = testCategories[selectedCategory];
    const fields = categoryConfig.fields;
    const normalRange = categoryConfig.normalRange;

    return (
      <div className="space-y-5">
        {/* Header */}
        <div className="text-center border-b pb-3">
          <h3 className="text-xl font-bold text-[#077cae]">MEDILEX LABORATORY</h3>
          <p className="text-xs text-gray-500">Medico-Legal Diagnostic Report</p>
        </div>
        {/* Patient Info Grid */}
        <div className="grid grid-cols-2 gap-3 text-sm bg-gray-50 p-3 rounded-lg">
          <div><span className="font-semibold text-[#077cae]">Patient:</span> {commonData.patientName || '—'}</div>
          <div><span className="font-semibold text-[#077cae]">Date:</span> {commonData.testDate}</div>
          <div><span className="font-semibold text-[#077cae]">Category:</span> {categoryConfig.name}</div>
          <div><span className="font-semibold text-[#077cae]">Technician:</span> {commonData.technicianName || '—'}</div>
        </div>
        {/* Test Results */}
        <div>
          <h4 className="font-semibold text-gray-800 border-l-3 border-[#077cae] pl-2 mb-2">Test Results</h4>
          <div className="grid grid-cols-1 gap-2">
            {fields.map(field => (
              <div key={field.name} className="flex justify-between items-center border-b border-gray-100 py-1">
                <span className="text-sm font-medium text-gray-600">{field.label}</span>
                <span className="text-sm text-gray-800">{dynamicData[field.name] || '—'}</span>
              </div>
            ))}
          </div>
        </div>
        {/* Reference Range */}
        <div className="bg-blue-50 p-3 rounded-lg text-xs">
          <span className="font-semibold">Reference Range:</span> {normalRange}
        </div>
        {/* Remarks */}
        {commonData.remarks && (
          <div className="bg-amber-50 p-3 rounded-lg text-xs">
            <span className="font-semibold">Remarks:</span> {commonData.remarks}
          </div>
        )}
        <div className="text-right text-xs text-gray-400 pt-2">Report preview • {new Date().toLocaleDateString()}</div>
      </div>
    );
  };

  const currentCategoryConfig = selectedCategory ? testCategories[selectedCategory] : null;
  const dynamicFields = currentCategoryConfig?.fields || [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-[#077cae]">Laboratory Workspace</p>
        <h1 className="text-2xl font-bold text-gray-800">Generate Professional Report</h1>
        <p className="text-sm text-gray-500 mt-1">Select a test category, fill the details, and get a beautifully formatted report</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Form Card */}
        <Card className="border-0 shadow-md bg-white">
          <CardHeader>
            <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#077cae]" />
              Report Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Category Selector with placeholder */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Test Category</label>
              <select
                value={selectedCategory}
                onChange={(e) => handleCategoryChange(e.target.value)}
                className="w-full rounded-md border border-gray-200 p-2 focus:ring-[#077cae] focus:border-[#077cae]"
              >
                <option value="" disabled>-- Select a test category --</option>
                {Object.keys(testCategories).map(cat => (
                  <option key={cat} value={cat}>{testCategories[cat].name}</option>
                ))}
              </select>
            </div>

            <Input
              name="patientName"
              placeholder="Patient Name"
              value={commonData.patientName}
              onChange={handleCommonChange}
              className="border-gray-200 focus:ring-[#077cae]"
            />
            <Input type="date" name="testDate" value={commonData.testDate} onChange={handleCommonChange} className="border-gray-200" />
            <Input
              name="technicianName"
              placeholder="Technician Name"
              value={commonData.technicianName}
              onChange={handleCommonChange}
              className="border-gray-200"
            />

            {/* Dynamic fields only if category selected */}
            {selectedCategory && (
              <div className="border-t pt-3 mt-2">
                <p className="text-sm font-semibold text-gray-700 mb-2">{currentCategoryConfig.name} Parameters</p>
                {dynamicFields.map(field => (
                  field.type === 'textarea' ? (
                    <Textarea
                      key={field.name}
                      name={field.name}
                      placeholder={field.placeholder}
                      rows={field.rows || 3}
                      value={dynamicData[field.name] || ''}
                      onChange={handleDynamicChange}
                      className="border-gray-200 mb-3"
                    />
                  ) : (
                    <Input
                      key={field.name}
                      name={field.name}
                      placeholder={field.placeholder}
                      value={dynamicData[field.name] || ''}
                      onChange={handleDynamicChange}
                      className="border-gray-200 mb-3"
                    />
                  )
                ))}
              </div>
            )}

            <Textarea
              name="remarks"
              placeholder="General Remarks / Clinical Notes (optional)"
              rows="2"
              value={commonData.remarks}
              onChange={handleCommonChange}
              className="border-gray-200"
            />

            <div className="flex gap-3 pt-2">
              <Button onClick={handleGeneratePDF} className="bg-[#077cae] hover:bg-[#066699] flex items-center gap-2">
                <Download className="h-4 w-4" /> Generate PDF
              </Button>
              <Button onClick={handlePrint} variant="outline" className="border-[#077cae] text-[#077cae] flex items-center gap-2">
                <Printer className="h-4 w-4" /> Print Report
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Professional Live Preview Card */}
        <Card className="border-0 shadow-md bg-white">
          <CardHeader>
            <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
              <Eye className="h-5 w-5 text-[#077cae]" />
              Live Report Preview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="p-4 bg-white rounded-lg border border-gray-200 min-h-[450px] shadow-inner">
              {getPreviewContent()}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default GenerateReports;