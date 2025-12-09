import React, { useState, useRef } from 'react';
import { Upload, Download, Eye, FileText } from 'lucide-react';

const ConvertView = ({
  events,
  setEvents,
  calendarUrls,
  setCalendarUrls,
  isDarkMode,
  parseICS,
  cardClasses
}) => {
  const fileInputRef = useRef(null);
  const [convertedContent, setConvertedContent] = useState('');
  const [convertedFilename, setConvertedFilename] = useState('');
  const [isConverting, setIsConverting] = useState(false);
  const [conversionStats, setConversionStats] = useState(null);

  const convertCsvToIcs = (csvContent) => {
    console.log('Starting CSV conversion...');
    const lines = csvContent.split(/\r?\n/).filter(line => line.trim());
    
    // Find the start of the schedule data - look for the header row with "Datum"
    let startIndex = -1;
    let headerRow = '';
    
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.includes('Datum') && line.includes('Dag') && line.includes('Från')) {
        startIndex = i;
        headerRow = line;
        break;
      }
    }

    if (startIndex === -1) {
      throw new Error('Kunde inte hitta schema-data i CSV-filen. Kontrollera att filen innehåller kolumnerna "Datum", "Dag", "Från".');
    }

    console.log('Found header at line:', startIndex, headerRow);

    // Find the end of the schedule data - look for "Saldoinformation" or empty lines
    let endIndex = lines.length;
    for (let i = startIndex + 1; i < lines.length; i++) {
      const line = lines[i];
      if (line.includes('Saldoinformation') || line.trim() === '' || line.includes('Tjänstetid')) {
        endIndex = i;
        break;
      }
    }

    console.log('Data range:', startIndex, 'to', endIndex);

    // Parse the header to find column positions
    const headers = headerRow.split(';').map(h => h.replace(/"/g, '').trim());
    console.log('Headers found:', headers);

    const getColumnIndex = (columnName) => {
      return headers.findIndex(h => h.toLowerCase().includes(columnName.toLowerCase()));
    };

    const datumIndex = getColumnIndex('datum');
    const dagIndex = getColumnIndex('dag');
    const franIndex = getColumnIndex('från');
    const tillIndex = getColumnIndex('till');
    const kodIndex = getColumnIndex('kod');
    const anteckningarIndex = getColumnIndex('anteckningar');

    console.log('Column indices:', {
      datum: datumIndex,
      dag: dagIndex,
      fran: franIndex,
      till: tillIndex,
      kod: kodIndex,
      anteckningar: anteckningarIndex
    });

    if (datumIndex === -1 || kodIndex === -1) {
      throw new Error('Kunde inte hitta nödvändiga kolumner (Datum, Kod) i CSV-filen.');
    }

    let icsContent = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//TC Calendar App//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH'
    ].join('\n') + '\n';

    let eventCount = 0;
    let skippedCount = 0;
    let lastValidDate = null;

    // Process each data row
    for (let i = startIndex + 1; i < endIndex; i++) {
      const line = lines[i];
      if (!line.trim()) continue;

      const values = line.split(';').map(v => v.replace(/"/g, '').trim());
      
      const datum = values[datumIndex] || '';
      const kod = values[kodIndex] || '';
      const fran = values[franIndex] || '';
      const till = values[tillIndex] || '';
      const anteckningar = anteckningarIndex >= 0 ? (values[anteckningarIndex] || '') : '';

      console.log('Processing row:', { datum, kod, fran, till, anteckningar });

      // Skip rows with * in Kod column (summary rows)
      if (kod === '*') {
        console.log('Skipping summary row with *');
        skippedCount++;
        continue;
      }

      // If this row has a date, store it for potential detail rows that follow
      if (datum && datum.length >= 8) {
        const dateParts = datum.match(/(\d{4})-(\d{2})-(\d{2})/);
        if (dateParts) {
          lastValidDate = {
            year: dateParts[1],
            month: dateParts[2],
            day: dateParts[3],
            dateStr: dateParts[1] + dateParts[2] + dateParts[3]
          };
        }
      }

      // Skip rows without code or without a valid date (either in this row or from previous row)
      if (!kod || (!datum && !lastValidDate)) {
        skippedCount++;
        continue;
      }

      // Use the date from this row if present, otherwise use the last valid date (for detail rows)
      let dateToUse = null;
      if (datum && datum.length >= 8) {
        const dateParts = datum.match(/(\d{4})-(\d{2})-(\d{2})/);
        if (dateParts) {
          dateToUse = {
            year: dateParts[1],
            month: dateParts[2],
            day: dateParts[3],
            dateStr: dateParts[1] + dateParts[2] + dateParts[3]
          };
        }
      } else if (lastValidDate) {
        // This is a detail row - use the last valid date
        dateToUse = lastValidDate;
      }

      if (!dateToUse) {
        console.log('No valid date found, skipping');
        skippedCount++;
        continue;
      }

      // Parse times
      let startTime = '090000'; // Default 09:00
      let endTime = '170000';   // Default 17:00
      let isNextDay = false;

      if (fran) {
        const timeMatch = fran.match(/(\d{1,2}):(\d{2})/);
        if (timeMatch) {
          const hours = timeMatch[1].padStart(2, '0');
          const minutes = timeMatch[2];
          startTime = hours + minutes + '00';
        }
      }

      if (till) {
        // Check for next day indicator 'n'
        isNextDay = till.includes('n');
        const cleanTill = till.replace('n', '').trim();
        const timeMatch = cleanTill.match(/(\d{1,2}):(\d{2})/);
        if (timeMatch) {
          const hours = timeMatch[1].padStart(2, '0');
          const minutes = timeMatch[2];
          endTime = hours + minutes + '00';
        }
      }

      // Create the event
      const eventId = Math.random().toString(36).substr(2, 9);
      
      icsContent += 'BEGIN:VEVENT\n';
      icsContent += `DTSTART:${dateToUse.dateStr}T${startTime}\n`;
      
      if (isNextDay) {
        // Calculate next day for end time
        const startDate = new Date(
          parseInt(dateToUse.year), 
          parseInt(dateToUse.month) - 1, 
          parseInt(dateToUse.day)
        );
        const endDate = new Date(startDate.getTime() + 24 * 60 * 60 * 1000);
        const endDateStr = endDate.getFullYear() + 
                          String(endDate.getMonth() + 1).padStart(2, '0') + 
                          String(endDate.getDate()).padStart(2, '0');
        icsContent += `DTEND:${endDateStr}T${endTime}\n`;
      } else {
        icsContent += `DTEND:${dateToUse.dateStr}T${endTime}\n`;
      }
      
      icsContent += `SUMMARY:${kod}\n`;
      icsContent += 'LOCATION:\n';
      if (anteckningar) {
        icsContent += `DESCRIPTION:${anteckningar}\n`;
      }
      icsContent += `UID:${eventId}@tcapp.com\n`;
      icsContent += 'END:VEVENT\n';
      
      eventCount++;
    }

    icsContent += 'END:VCALENDAR';
    
    console.log(`Conversion completed. Events created: ${eventCount}, Skipped rows: ${skippedCount}`);
    
    return {
      content: icsContent,
      stats: {
        eventsCreated: eventCount,
        rowsSkipped: skippedCount,
        totalRows: endIndex - startIndex - 1
      }
    };
  };

  const downloadIcs = (content, filename = 'calendar.ics') => {
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCsvUpload = async (file) => {
    setIsConverting(true);
    setConvertedContent('');
    setConversionStats(null);
    
    try {
      const content = await file.text();
      const result = convertCsvToIcs(content);
      
      const timestamp = new Date().toISOString().slice(0, 10);
      const filename = `arbetsschema_${timestamp}.ics`;
      
      setConvertedContent(result.content);
      setConvertedFilename(filename);
      setConversionStats(result.stats);
      
    } catch (error) {
      console.error('Conversion error:', error);
      alert('Fel vid konvertering av CSV: ' + error.message);
      setConvertedContent('');
      setConversionStats(null);
    } finally {
      setIsConverting(false);
    }
  };

  const handleDownload = () => {
    if (convertedContent) {
      downloadIcs(convertedContent, convertedFilename);
    }
  };

  const handleImportToCalendar = () => {
    if (convertedContent) {
      try {
        const newEvents = parseICS(convertedContent);
        const calendarId = Math.random().toString(36).substr(2, 9);
        
        setEvents([...events, ...newEvents.map(e => ({ ...e, calendarId }))]);
        setCalendarUrls([...calendarUrls, {
          id: calendarId,
          url: convertedFilename,
          name: 'Konverterad från CSV'
        }]);
        
        alert(`${newEvents.length} händelser har importerats till kalendern!`);
      } catch (error) {
        alert('Fel vid import till kalender: ' + error.message);
      }
    }
  };

  return (
    <div className="space-y-6">
      <h2 className={'text-2xl font-bold ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>
        Konvertera CSV till ICS
      </h2>
      
      <div className={'rounded-lg shadow-sm border p-6 space-y-4 ' + cardClasses}>
        <div className={'rounded-lg p-4 ' + (isDarkMode ? 'bg-blue-900 bg-opacity-50' : 'bg-blue-50')}>
          <p className={'text-sm ' + (isDarkMode ? 'text-blue-200' : 'text-blue-800')}>
            Ladda upp din CSV-fil från Timecare för att konvertera den till ICS-format som kan importeras i Outlook.
            Filen ska innehålla kolumnerna: Datum, Dag, Från, Till, Kod, och Anteckningar.
          </p>
        </div>
        
        <input
          type="file"
          accept=".csv,.txt"
          className="hidden"
          ref={fileInputRef}
          onChange={(e) => {
            const file = e.target.files[0];
            if (file) {
              handleCsvUpload(file);
              e.target.value = '';
            }
          }}
        />
        
        <div className="text-center">
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isConverting}
            className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors mx-auto disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Upload size={20} />
            {isConverting ? 'Konverterar...' : 'Ladda upp CSV-fil'}
          </button>
        </div>
      </div>

      {/* Conversion Results */}
      {(convertedContent || conversionStats) && (
        <div className={'rounded-lg shadow-sm border p-6 space-y-4 ' + cardClasses}>
          <h3 className={'text-lg font-medium ' + (isDarkMode ? 'text-white' : 'text-gray-900')}>
            Konverteringsresultat
          </h3>
          
          {conversionStats && (
            <div className={'rounded-lg p-4 ' + (isDarkMode ? 'bg-green-900 bg-opacity-50' : 'bg-green-50')}>
              <div className={'text-sm ' + (isDarkMode ? 'text-green-200' : 'text-green-800')}>
                <p>✅ Konvertering slutförd!</p>
                <p>📅 Händelser skapade: {conversionStats.eventsCreated}</p>
                <p>📄 Rader behandlade: {conversionStats.totalRows}</p>
                {conversionStats.rowsSkipped > 0 && (
                  <p>⚠️ Rader hoppades över: {conversionStats.rowsSkipped}</p>
                )}
              </div>
            </div>
          )}
          
          {convertedContent && (
            <>
              <div className="flex gap-2 mb-4">
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <Download size={18} />
                  Ladda ner ICS-fil
                </button>
                
                <button
                  onClick={handleImportToCalendar}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
                >
                  <Eye size={18} />
                  Importera till kalender
                </button>
              </div>
              
              <div>
                <label className={'block text-sm font-medium mb-2 ' + (isDarkMode ? 'text-white' : 'text-gray-700')}>
                  <FileText size={16} className="inline mr-1" />
                  ICS-innehåll:
                </label>
                <textarea
                  value={convertedContent}
                  readOnly
                  className={'w-full h-64 px-3 py-2 border rounded-lg font-mono text-xs ' + (isDarkMode ? 'bg-gray-700 border-gray-600 text-white' : 'bg-gray-50 border-gray-300')}
                  placeholder="Konverterat ICS-innehåll visas här..."
                />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default ConvertView;
