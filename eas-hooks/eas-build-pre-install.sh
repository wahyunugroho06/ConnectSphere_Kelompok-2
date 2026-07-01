#!/bin/bash
echo "Patching gradle-wrapper.properties to use Gradle 8.8..."
WRAPPER_FILE="$EAS_BUILD_WORKINGDIR/android/gradle/wrapper/gradle-wrapper.properties"
if [ -f "$WRAPPER_FILE" ]; then
  sed -i 's|gradle-9\.0\.0-bin|gradle-8.8.0-bin|g' "$WRAPPER_FILE"
  echo "Patched: $(cat $WRAPPER_FILE | grep distributionUrl)"
else
  echo "Warning: gradle-wrapper.properties not found"
fi
