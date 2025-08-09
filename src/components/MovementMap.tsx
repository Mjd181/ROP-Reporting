import 'leaflet/dist/leaflet.css';
import { Clock, MapPin, Navigation, Signal } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer } from 'react-leaflet';

// Fix for default markers in react-leaflet
import L from 'leaflet';
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

interface MovementPoint {
  id: string;
  cellId: string;
  siteName: string;
  latitude: number;
  longitude: number;
  timestamp: string;
  signalStrength: number;
  callDuration?: number;
  callType?: string;
}

interface MovementMapProps {
  movements: MovementPoint[];
  selectedCellId?: string;
  selectedSiteName?: string;
}

const MovementMap: React.FC<MovementMapProps> = ({ movements, selectedCellId, selectedSiteName }) => {
  const [filteredMovements, setFilteredMovements] = useState<MovementPoint[]>(movements);
  const [selectedMovement, setSelectedMovement] = useState<MovementPoint | null>(null);
  const [showPath, setShowPath] = useState(true);

  // Filter movements based on selection
  useEffect(() => {
    let filtered = movements;
    
    if (selectedCellId) {
      filtered = filtered.filter(m => m.cellId === selectedCellId);
    }
    
    if (selectedSiteName) {
      filtered = filtered.filter(m => m.siteName === selectedSiteName);
    }
    
    setFilteredMovements(filtered);
  }, [movements, selectedCellId, selectedSiteName]);

  // Calculate center of the map
  const center = filteredMovements.length > 0 
    ? [filteredMovements[0].latitude, filteredMovements[0].longitude] as [number, number]
    : [23.5880, 58.3829] as [number, number]; // Default to Muscat, Oman

  // Create path coordinates for the movement trail
  const pathCoordinates = filteredMovements.map(m => [m.latitude, m.longitude] as [number, number]);

  const getSignalColor = (strength: number) => {
    if (strength >= 80) return '#10B981'; // Green
    if (strength >= 60) return '#F59E0B'; // Yellow
    if (strength >= 40) return '#F97316'; // Orange
    return '#EF4444'; // Red
  };

  const getSignalSize = (strength: number) => {
    return Math.max(6, strength / 10);
  };

  return (
    <div className="bg-gray-900 rounded-lg p-6 border border-gray-800">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-white">Movement Tracking Map</h3>
          <p className="text-sm text-gray-400">
            {selectedCellId ? `Cell ID: ${selectedCellId}` : ''}
            {selectedSiteName ? `Site: ${selectedSiteName}` : ''}
            {!selectedCellId && !selectedSiteName ? 'All movements' : ''}
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <label className="flex items-center space-x-2 text-sm text-gray-300">
            <input
              type="checkbox"
              checked={showPath}
              onChange={(e) => setShowPath(e.target.checked)}
              className="rounded border-gray-600 bg-gray-700 text-blue-500 focus:ring-blue-500"
            />
            <span>Show Path</span>
          </label>
          <div className="text-sm text-gray-400">
            {filteredMovements.length} points
          </div>
        </div>
      </div>

      <div className="relative h-96 rounded-lg overflow-hidden">
        <MapContainer
          center={center}
          zoom={12}
          className="h-full w-full"
          style={{ background: '#1f2937' }}
        >
          <TileLayer
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          />

          {/* Movement Path */}
          {showPath && pathCoordinates.length > 1 && (
            <Polyline
              positions={pathCoordinates}
              color="#3B82F6"
              weight={3}
              opacity={0.8}
            />
          )}

          {/* Movement Points */}
          {filteredMovements.map((movement, index) => (
            <CircleMarker
              key={movement.id}
              center={[movement.latitude, movement.longitude]}
              radius={getSignalSize(movement.signalStrength)}
              fillColor={getSignalColor(movement.signalStrength)}
              color="#ffffff"
              weight={2}
              opacity={1}
              fillOpacity={0.8}
              eventHandlers={{
                click: () => setSelectedMovement(movement),
              }}
            >
              <Popup>
                <div className="p-2">
                  <h4 className="font-semibold text-gray-900">{movement.siteName}</h4>
                  <div className="space-y-1 text-sm text-gray-600">
                    <div className="flex items-center space-x-2">
                      <Signal className="h-3 w-3" />
                      <span>Cell ID: {movement.cellId}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Clock className="h-3 w-3" />
                      <span>{new Date(movement.timestamp).toLocaleString()}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <MapPin className="h-3 w-3" />
                      <span>{movement.latitude.toFixed(4)}, {movement.longitude.toFixed(4)}</span>
                    </div>
                    {movement.callDuration && (
                      <div className="flex items-center space-x-2">
                        <Navigation className="h-3 w-3" />
                        <span>Duration: {movement.callDuration}s</span>
                      </div>
                    )}
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: getSignalColor(movement.signalStrength) }}></div>
                      <span>Signal: {movement.signalStrength}%</span>
                    </div>
                  </div>
                </div>
              </Popup>
            </CircleMarker>
          ))}
        </MapContainer>
      </div>

      {/* Movement Details Panel */}
      {selectedMovement && (
        <div className="mt-4 p-4 bg-gray-800 rounded-lg">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-white font-medium">Movement Details</h4>
            <button
              onClick={() => setSelectedMovement(null)}
              className="text-gray-400 hover:text-white"
            >
              ×
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-400">Site Name:</span>
              <div className="text-white font-medium">{selectedMovement.siteName}</div>
            </div>
            <div>
              <span className="text-gray-400">Cell ID:</span>
              <div className="text-white font-medium">{selectedMovement.cellId}</div>
            </div>
            <div>
              <span className="text-gray-400">Timestamp:</span>
              <div className="text-white">{new Date(selectedMovement.timestamp).toLocaleString()}</div>
            </div>
            <div>
              <span className="text-gray-400">Signal Strength:</span>
              <div className="text-white">{selectedMovement.signalStrength}%</div>
            </div>
            <div>
              <span className="text-gray-400">Coordinates:</span>
              <div className="text-white">{selectedMovement.latitude.toFixed(6)}, {selectedMovement.longitude.toFixed(6)}</div>
            </div>
            {selectedMovement.callDuration && (
              <div>
                <span className="text-gray-400">Call Duration:</span>
                <div className="text-white">{selectedMovement.callDuration}s</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="mt-4 flex items-center justify-center space-x-6 text-sm">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-green-500"></div>
          <span className="text-gray-300">Strong Signal (80-100%)</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
          <span className="text-gray-300">Good Signal (60-79%)</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-orange-500"></div>
          <span className="text-gray-300">Fair Signal (40-59%)</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <span className="text-gray-300">Weak Signal (&lt;40%)</span>
        </div>
      </div>
    </div>
  );
};

export default MovementMap;
