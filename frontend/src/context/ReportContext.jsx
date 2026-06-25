import React, { createContext, useState, useContext } from 'react';

const ReportContext = createContext();

export const useReports = () => useContext(ReportContext);

export const ReportProvider = ({ children }) => {
  const [reports, setReports] = useState([]);

  const addReport = (report) => {
    setReports(prev => [...prev, { ...report, id: Date.now(), uploadedAt: new Date().toISOString() }]);
  };

  const getReportsByPatient = (patientId) => {
    return reports.filter(r => r.patientId === patientId);
  };

  return (
    <ReportContext.Provider value={{ reports, addReport, getReportsByPatient }}>
      {children}
    </ReportContext.Provider>
  );
};