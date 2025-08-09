#!/bin/bash

# ROP Reporting System - Deployment Package Creator
# This script creates a complete deployment package for distribution

set -e

# Configuration
PACKAGE_NAME="rop-reporting-system"
PACKAGE_VERSION="1.0.0"
BUILD_DIR="deployment-package"
DIST_DIR="dist"

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}================================${NC}"
echo -e "${BLUE}  Creating Deployment Package${NC}"
echo -e "${BLUE}================================${NC}"
echo ""

# Clean previous builds
print_status() {
    echo -e "${GREEN}[INFO]${NC} $1"
}

print_status "Cleaning previous builds..."
rm -rf $BUILD_DIR $DIST_DIR
mkdir -p $BUILD_DIR $DIST_DIR

# Build the application
print_status "Building the React application..."
npm run build

# Copy application files
print_status "Copying application files..."
cp -r build/* $BUILD_DIR/
cp -r server $BUILD_DIR/
cp -r src $BUILD_DIR/
cp -r public $BUILD_DIR/

# Copy configuration files
print_status "Copying configuration files..."
cp package*.json $BUILD_DIR/
cp server/package*.json $BUILD_DIR/server/
cp tsconfig.json $BUILD_DIR/
cp tailwind.config.js $BUILD_DIR/
cp postcss.config.js $BUILD_DIR/
cp nginx.conf $BUILD_DIR/
cp ecosystem.config.js $BUILD_DIR/
cp docker-compose.yml $BUILD_DIR/
cp Dockerfile $BUILD_DIR/
cp env.example $BUILD_DIR/

# Copy deployment scripts
print_status "Copying deployment scripts..."
cp install.sh $BUILD_DIR/
cp create-deployment-package.sh $BUILD_DIR/

# Create README for deployment package
print_status "Creating deployment README..."
cat > $BUILD_DIR/README.md << 'EOF'
# ROP Reporting System - Deployment Package

## Quick Installation

1. **Make the installer executable:**
   ```bash
   chmod +x install.sh
   ```

2. **Run the installer:**
   ```bash
   ./install.sh
   ```

3. **Start the application:**
   ```bash
   ./start.sh
   ```

## What's Included

- **Frontend**: React application with TypeScript
- **Backend**: Node.js/Express server
- **Database**: PostgreSQL configuration
- **Process Management**: PM2 configuration
- **Containerization**: Docker and Docker Compose
- **Reverse Proxy**: Nginx configuration
- **Monitoring**: Built-in logging and health checks

## System Requirements

- Node.js 18+ 
- npm
- PostgreSQL database
- PM2 (installed automatically)
- Docker (optional, for containerized deployment)

## Deployment Options

### 1. Traditional Deployment
```bash
./install.sh
./start.sh
```

### 2. Docker Deployment
```bash
docker-compose up -d
```

### 3. PM2 Only
```bash
npm run install:all
pm2 start ecosystem.config.js --env production
```

## Configuration

1. Edit `.env` file with your database credentials
2. Configure database connection in `server/config/database.ts`
3. Set up Nginx reverse proxy if needed

## Access

After installation, access the application at:
- **Local**: http://localhost:3000
- **Network**: http://YOUR_SERVER_IP:3000

## Support

- Check `DEPLOYMENT.md` for detailed instructions
- View logs: `pm2 logs rop-reporting`
- Check status: `pm2 status`
- Monitor: `pm2 monit`

## File Structure

```
rop-reporting-system/
├── server/           # Backend server
├── src/             # Frontend source
├── public/          # Static files
├── build/           # Built frontend
├── install.sh       # Installation script
├── start.sh         # Start script
├── stop.sh          # Stop script
├── restart.sh       # Restart script
├── status.sh        # Status script
├── ecosystem.config.js # PM2 configuration
├── docker-compose.yml  # Docker configuration
├── nginx.conf       # Nginx configuration
└── README.md        # This file
```
EOF

# Create a simple installation script for the package
print_status "Creating package installation script..."
cat > $BUILD_DIR/quick-install.sh << 'EOF'
#!/bin/bash

echo "ROP Reporting System - Quick Install"
echo "===================================="

# Check if install.sh exists
if [ -f "install.sh" ]; then
    echo "Running installer..."
    chmod +x install.sh
    ./install.sh
else
    echo "Error: install.sh not found!"
    exit 1
fi
EOF

chmod +x $BUILD_DIR/quick-install.sh

# Create a version file
print_status "Creating version file..."
cat > $BUILD_DIR/VERSION << EOF
ROP Reporting System
Version: ${PACKAGE_VERSION}
Build Date: $(date)
Build Host: $(hostname)
EOF

# Create a checksum file
print_status "Creating checksums..."
cd $BUILD_DIR
find . -type f -exec sha256sum {} \; > CHECKSUMS.sha256
cd ..

# Create the final package
print_status "Creating final package..."
cd $BUILD_DIR
tar -czf ../$DIST_DIR/${PACKAGE_NAME}-${PACKAGE_VERSION}.tar.gz .
cd ..

# Create ZIP package for Windows users
print_status "Creating ZIP package..."
cd $BUILD_DIR
zip -r ../$DIST_DIR/${PACKAGE_NAME}-${PACKAGE_VERSION}.zip .
cd ..

# Create a simple extraction script
print_status "Creating extraction script..."
cat > $DIST_DIR/extract.sh << 'EOF'
#!/bin/bash

PACKAGE_NAME="rop-reporting-system-1.0.0"

echo "Extracting ROP Reporting System..."
echo "=================================="

# Check if tar.gz exists
if [ -f "${PACKAGE_NAME}.tar.gz" ]; then
    echo "Extracting from tar.gz..."
    tar -xzf "${PACKAGE_NAME}.tar.gz"
    echo "Extraction complete!"
    echo ""
    echo "Next steps:"
    echo "1. cd ${PACKAGE_NAME}"
    echo "2. chmod +x install.sh"
    echo "3. ./install.sh"
elif [ -f "${PACKAGE_NAME}.zip" ]; then
    echo "Extracting from zip..."
    unzip "${PACKAGE_NAME}.zip"
    echo "Extraction complete!"
    echo ""
    echo "Next steps:"
    echo "1. cd ${PACKAGE_NAME}"
    echo "2. chmod +x install.sh"
    echo "3. ./install.sh"
else
    echo "Error: No package files found!"
    echo "Expected: ${PACKAGE_NAME}.tar.gz or ${PACKAGE_NAME}.zip"
    exit 1
fi
EOF

chmod +x $DIST_DIR/extract.sh

# Create Windows batch file
print_status "Creating Windows batch file..."
cat > $DIST_DIR/extract.bat << 'EOF'
@echo off
echo Extracting ROP Reporting System...
echo ==================================

set PACKAGE_NAME=rop-reporting-system-1.0.0

if exist "%PACKAGE_NAME%.zip" (
    echo Extracting from zip...
    powershell -command "Expand-Archive -Path '%PACKAGE_NAME%.zip' -DestinationPath '.' -Force"
    echo Extraction complete!
    echo.
    echo Next steps:
    echo 1. cd %PACKAGE_NAME%
    echo 2. npm run install:all
    echo 3. npm run deploy:build
    echo 4. npm start
) else (
    echo Error: %PACKAGE_NAME%.zip not found!
    pause
    exit /b 1
)

pause
EOF

# Create package information
print_status "Creating package information..."
cat > $DIST_DIR/PACKAGE_INFO.txt << EOF
ROP Reporting System - Deployment Package
========================================

Package Name: ${PACKAGE_NAME}
Version: ${PACKAGE_VERSION}
Build Date: $(date)
Build Host: $(hostname)

Files Included:
- ${PACKAGE_NAME}-${PACKAGE_VERSION}.tar.gz (Linux/macOS)
- ${PACKAGE_NAME}-${PACKAGE_VERSION}.zip (Windows)
- extract.sh (Linux/macOS extraction script)
- extract.bat (Windows extraction script)

Installation:
1. Extract the package using the appropriate extraction script
2. Navigate to the extracted directory
3. Run the installation script: ./install.sh (Linux/macOS) or follow Windows instructions

System Requirements:
- Node.js 18+
- npm
- PostgreSQL database
- PM2 (installed automatically)

For detailed instructions, see the README.md file in the extracted package.

Support:
- Check the README.md file
- Review DEPLOYMENT.md for deployment options
- Check logs and status using PM2 commands
EOF

# Clean up build directory
print_status "Cleaning up build files..."
rm -rf $BUILD_DIR

# Display final information
echo ""
echo -e "${GREEN}================================${NC}"
echo -e "${GREEN}  Package Created Successfully!${NC}"
echo -e "${GREEN}================================${NC}"
echo ""
print_status "Deployment package created in: $DIST_DIR/"
echo ""
print_status "Package contents:"
echo "- ${PACKAGE_NAME}-${PACKAGE_VERSION}.tar.gz (Linux/macOS)"
echo "- ${PACKAGE_NAME}-${PACKAGE_VERSION}.zip (Windows)"
echo "- extract.sh (Linux/macOS extraction)"
echo "- extract.bat (Windows extraction)"
echo "- PACKAGE_INFO.txt (Package information)"
echo ""
print_status "To distribute:"
echo "1. Copy the entire $DIST_DIR/ folder to your distribution location"
echo "2. Users can download and extract the appropriate package for their OS"
echo "3. Follow the installation instructions in the extracted package"
echo ""
print_status "Package size:"
du -sh $DIST_DIR/*
echo ""
print_status "Ready for distribution!"
