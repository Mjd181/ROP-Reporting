import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Activity, MapPin, Signal, Wifi } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, Tooltip } from 'react-leaflet';
import api from '../services/api';

// Fix for Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

interface SiteCellData {
  cellName: string;
  mmeName: string;
  siteId: string;
  cellType: string;
  cellFrequencyBand: string;
  antennaName: string;
  antennaLocationType: string;
  antennaType: string;
  antennaMountType: string;
  antennaLongitude: number;
  antennaLatitude: number;
  antennaHeight: number;
  antennaAzimuth: number;
  antennaERP: number;
  antennaMechanicalDowntilt: number;
  antennaElectricalDowntilt: number;
  antennaRotation: number;
  antennaHBW: number;
  antennaVBW: number;
  antennaModel: string;
  antennaClass: string;
  wilaya: string;
  governorate: string;
  eNBId: string;
  cellId: string;
  tac: string;
  ecgi: string;
  mcc: string;
  mnc: string;
}

const SiteCellMap: React.FC = () => {
  const [siteData, setSiteData] = useState<SiteCellData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedGovernorate, setSelectedGovernorate] = useState<string>('all');
  const [selectedCellType, setSelectedCellType] = useState<string>('all');
  const [selectedAntennaType, setSelectedAntennaType] = useState<string>('all');

  useEffect(() => {
    fetchSiteData();
  }, []);

  const fetchSiteData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/sites');
      setSiteData(response.data);
    } catch (err) {
      console.error('Error fetching site data:', err);
      setError('Failed to load site data. Please check your connection.');
    } finally {
      setLoading(false);
    }
  };

  const getGovernorates = () => {
    const governorates = Array.from(new Set(siteData.map(site => site.governorate).filter(Boolean)));
    return governorates.sort();
  };

  const getCellTypes = () => {
    const cellTypes = Array.from(new Set(siteData.map(site => site.cellType).filter(Boolean)));
    return cellTypes.sort();
  };

  const getAntennaTypes = () => {
    const antennaTypes = Array.from(new Set(siteData.map(site => site.antennaType).filter(Boolean)));
    return antennaTypes.sort();
  };

  const getFilteredData = () => {
    return siteData.filter(site => {
      const governorateMatch = selectedGovernorate === 'all' || site.governorate === selectedGovernorate;
      const cellTypeMatch = selectedCellType === 'all' || site.cellType === selectedCellType;
      const antennaTypeMatch = selectedAntennaType === 'all' || site.antennaType === selectedAntennaType;
      return governorateMatch && cellTypeMatch && antennaTypeMatch;
    });
  };

  const getMapCenter = () => {
    if (siteData.length === 0) {
      return [23.5880, 58.3829]; // Default to Muscat
    }

    const validSites = siteData.filter(site => 
      site.antennaLatitude !== 0 && site.antennaLongitude !== 0
    );

    if (validSites.length === 0) {
      return [23.5880, 58.3829]; // Default to Muscat
    }

    const avgLat = validSites.reduce((sum, site) => sum + site.antennaLatitude, 0) / validSites.length;
    const avgLng = validSites.reduce((sum, site) => sum + site.antennaLongitude, 0) / validSites.length;
    
    return [avgLat, avgLng];
  };

  const getMarkerColor = (cellType: string) => {
    switch (cellType?.toLowerCase()) {
      case '4g':
        return '#3b82f6'; // Blue
      case '3g':
        return '#10b981'; // Green
      case '5g':
        return '#8b5cf6'; // Purple
      case '2g':
        return '#f59e0b'; // Yellow
      default:
        return '#6b7280'; // Gray
    }
  };

  const getMarkerRadius = (antennaHeight: number) => {
    // Scale radius based on antenna height (min 3, max 8)
    return Math.max(3, Math.min(8, 3 + (antennaHeight / 20)));
  };

  if (loading) {
    return (
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p className="text-gray-400">Loading site and cell data...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <div className="text-center text-red-400">
          <p>Error loading site data: {error}</p>
          <button 
            onClick={fetchSiteData}
            className="mt-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Show empty state if no data
  if (siteData.length === 0) {
    return (
      <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
        <div className="text-center text-gray-400">
          <MapPin className="h-12 w-12 mx-auto mb-4 text-gray-600" />
          <p className="text-lg font-medium mb-2">No Site Data Available</p>
          <p className="text-sm mb-4">Upload site and cell data using the Site & Cell Manager to view the network map.</p>
          <button 
            onClick={fetchSiteData}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Refresh Data
          </button>
        </div>
      </div>
    );
  }

  const filteredData = getFilteredData();
  const mapCenter = getMapCenter();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Site & Cell Network Map</h2>
          <p className="text-gray-400 text-sm">
            {filteredData.length} sites displayed • Total: {siteData.length} sites
          </p>
        </div>
        <div className="flex items-center space-x-2 text-sm text-gray-400">
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 rounded-full bg-blue-500"></div>
            <span>4G</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span>3G</span>
          </div>
          <div className="flex items-center space-x-1">
            <div className="w-3 h-3 rounded-full bg-purple-500"></div>
            <span>5G</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Governorate
            </label>
            <select
              value={selectedGovernorate}
              onChange={(e) => setSelectedGovernorate(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Governorates</option>
              {getGovernorates().map(governorate => (
                <option key={governorate} value={governorate}>
                  {governorate}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Cell Type
            </label>
            <select
              value={selectedCellType}
              onChange={(e) => setSelectedCellType(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Types</option>
              {getCellTypes().map(cellType => (
                <option key={cellType} value={cellType}>
                  {cellType}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">
              Antenna Type
            </label>
            <select
              value={selectedAntennaType}
              onChange={(e) => setSelectedAntennaType(e.target.value)}
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Types</option>
              {getAntennaTypes().map(antennaType => (
                <option key={antennaType} value={antennaType}>
                  {antennaType}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Map */}
      <div className="bg-gray-900 rounded-lg border border-gray-800 overflow-hidden">
        <div className="h-96">
          <MapContainer
            center={mapCenter as [number, number]}
            zoom={8}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            />
            
            {filteredData.map((site, index) => (
              <CircleMarker
                key={`${site.siteId}-${site.cellId}-${index}`}
                center={[site.antennaLatitude, site.antennaLongitude]}
                radius={getMarkerRadius(site.antennaHeight)}
                fillColor={getMarkerColor(site.cellType)}
                color={getMarkerColor(site.cellType)}
                weight={2}
                opacity={0.8}
                fillOpacity={0.6}
              >
                <Tooltip>
                  <div className="text-sm">
                    <strong>{site.cellName}</strong><br/>
                    Site: {site.siteId}<br/>
                    Type: {site.cellType}<br/>
                    Frequency: {site.cellFrequencyBand}
                  </div>
                </Tooltip>
                
                <Popup>
                  <div className="text-sm space-y-2">
                    <div className="font-bold text-lg">{site.cellName}</div>
                    
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-gray-500">Site ID:</span><br/>
                        <span className="font-medium">{site.siteId}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Cell ID:</span><br/>
                        <span className="font-medium">{site.cellId}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Cell Type:</span><br/>
                        <span className="font-medium">{site.cellType}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Frequency:</span><br/>
                        <span className="font-medium">{site.cellFrequencyBand}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">TAC:</span><br/>
                        <span className="font-medium">{site.tac}</span>
                      </div>
                      <div>
                        <span className="text-gray-500">Governorate:</span><br/>
                        <span className="font-medium">{site.governorate}</span>
                      </div>
                    </div>
                    
                    <div className="border-t pt-2">
                      <div className="text-gray-500 text-xs">Antenna Details:</div>
                      <div className="text-xs">
                        Type: {site.antennaType} | Height: {site.antennaHeight}m<br/>
                        Azimuth: {site.antennaAzimuth}° | ERP: {site.antennaERP}dBm
                      </div>
                    </div>
                  </div>
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-500/20 rounded-lg">
              <Signal className="h-5 w-5 text-blue-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Total Sites</p>
              <p className="text-xl font-bold text-white">{siteData.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-500/20 rounded-lg">
              <Wifi className="h-5 w-5 text-green-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">4G Sites</p>
              <p className="text-xl font-bold text-white">
                {siteData.filter(site => site.cellType === '4G').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <Activity className="h-5 w-5 text-purple-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">3G Sites</p>
              <p className="text-xl font-bold text-white">
                {siteData.filter(site => site.cellType === '3G').length}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-gray-900 rounded-lg p-4 border border-gray-800">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-yellow-500/20 rounded-lg">
              <MapPin className="h-5 w-5 text-yellow-400" />
            </div>
            <div>
              <p className="text-sm text-gray-400">Governorates</p>
              <p className="text-xl font-bold text-white">{getGovernorates().length}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SiteCellMap;
