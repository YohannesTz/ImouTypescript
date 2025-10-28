#!/bin/bash

# Test script for recording functionality without frontend
SERVER_URL="http://localhost:3000"
DEVICE_ID="your-device-id"  # Replace with actual device ID
CHANNEL_ID="0"              # Usually 0 for main channel

echo "🎬 Testing Imou Recording API without frontend"
echo "================================================"

# 1. Test health check
echo "1. Testing health check..."
curl -s "$SERVER_URL/api/health" | jq '.status'

# 2. Get devices (to find actual device ID)
echo -e "\n2. Getting available devices..."
curl -s "$SERVER_URL/api/devices" | jq '.devices[] | {deviceId, deviceName, isOnline}'

# 3. Start recording
echo -e "\n3. Starting recording..."
START_RESPONSE=$(curl -s -X POST "$SERVER_URL/api/devices/$DEVICE_ID/channels/$CHANNEL_ID/recording/start" \
  -H "Content-Type: application/json")
echo $START_RESPONSE | jq '.'

# Extract filename from response
FILENAME=$(echo $START_RESPONSE | jq -r '.filename // "unknown"')
echo "Recording filename: $FILENAME"

# 4. Wait a bit
echo -e "\n4. Recording for 10 seconds..."
sleep 10

# 5. Stop recording
echo -e "\n5. Stopping recording..."
curl -s -X POST "$SERVER_URL/api/devices/$DEVICE_ID/channels/$CHANNEL_ID/recording/stop" \
  -H "Content-Type: application/json" | jq '.'

# 6. Query existing local recordings (from device storage)
echo -e "\n6. Querying local recordings from device..."
END_TIME=$(date -u +"%Y-%m-%d %H:%M:%S")
BEGIN_TIME=$(date -u -d "1 day ago" +"%Y-%m-%d %H:%M:%S")

curl -s "$SERVER_URL/api/devices/$DEVICE_ID/channels/$CHANNEL_ID/recordings?beginTime=$BEGIN_TIME&endTime=$END_TIME" | jq '.'

# 7. Get recording bitmap for current month
echo -e "\n7. Getting recording calendar bitmap..."
YEAR=$(date +%Y)
MONTH=$(date +%m)

curl -s "$SERVER_URL/api/devices/$DEVICE_ID/channels/$CHANNEL_ID/recordings/bitmap?year=$YEAR&month=$MONTH" | jq '.'

echo -e "\n✅ Recording test completed!"