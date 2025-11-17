import { Stack } from 'expo-router';
import { Platform, View, Text, ActivityIndicator, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { useRef, useState } from 'react';

export default function Home() {
  const webViewRef = useRef<WebView>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // For Android Emulator, use 10.0.2.2 instead of localhost
  // For iOS Simulator and physical devices, use your computer's local IP
  // Your local IP: 192.168.68.101 (update this if it changes)
  const getWebUrl = () => {
    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:4200';
    }
    // iOS Simulator or physical device - use local IP
    // Change this to your computer's IP if different
    return 'http://192.168.68.101:4200';
  };

  const handleRetry = () => {
    setError(null);
    setLoading(true);
    setRetryCount(prev => prev + 1);
    webViewRef.current?.reload();
  };

  const injectedJavaScript = `
    (function() {
      // Clear localStorage and sessionStorage to remove cached production URLs
      try {
        localStorage.clear();
        sessionStorage.clear();
        console.log('Cache cleared');
      } catch(e) {
        console.error('Error clearing cache:', e);
      }
      true; // Required for iOS
    })();
  `;

  return (
    <SafeAreaView className={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      {error ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#fff' }}>
          <Text style={{ fontSize: 18, fontWeight: 'bold', marginBottom: 10, color: '#333' }}>
            Connection Error
          </Text>
          <Text style={{ fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 20 }}>
            {error}
          </Text>
          <Text style={{ fontSize: 12, color: '#999', textAlign: 'center', marginBottom: 20 }}>
            Trying to connect to: {getWebUrl()}
          </Text>
          <TouchableOpacity
            onPress={handleRetry}
            style={{
              backgroundColor: '#007AFF',
              paddingHorizontal: 20,
              paddingVertical: 10,
              borderRadius: 8,
            }}
          >
            <Text style={{ color: '#fff', fontSize: 16, fontWeight: '600' }}>
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          {loading && (
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff', zIndex: 1 }}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={{ marginTop: 10, color: '#666' }}>Loading...</Text>
            </View>
          )}
          <WebView 
            ref={webViewRef}
            key={retryCount}
            source={{ uri: getWebUrl() }} 
            style={{ flex: 1 }}
            cacheEnabled={false}
            incognito={true}
            injectedJavaScript={injectedJavaScript}
            startInLoadingState={true}
            onLoadStart={() => {
              setLoading(true);
              setError(null);
            }}
            onLoadEnd={() => {
              setLoading(false);
            }}
            onError={(syntheticEvent) => {
              const { nativeEvent } = syntheticEvent;
              console.warn('WebView error: ', nativeEvent);
              console.warn('Failed URL: ', nativeEvent.url || getWebUrl());
              setLoading(false);
              
              // Handle different error codes
              if (nativeEvent.code === -1001 || nativeEvent.code === -1004) {
                setError(`Connection timeout. Please check:\n\n1. Angular dev server is running\n2. Server is accessible at ${getWebUrl()}\n3. Both devices are on the same network`);
              } else {
                setError(`Failed to load: ${nativeEvent.description || 'Unknown error'}`);
              }
            }}
            onHttpError={(syntheticEvent) => {
              const { nativeEvent } = syntheticEvent;
              console.warn('WebView HTTP error: ', nativeEvent);
              console.warn('Failed URL: ', nativeEvent.url || getWebUrl());
              setLoading(false);
              setError(`HTTP Error ${nativeEvent.statusCode}: ${nativeEvent.description || 'Server error'}`);
            }}
            onShouldStartLoadWithRequest={(request) => {
              // Block navigation to production URLs
              if (request.url.includes('brgykonekweb.up.railway.app')) {
                console.warn('Blocked production URL:', request.url);
                // Reload the local URL instead
                webViewRef.current?.reload();
                return false;
              }
              return true;
            }}
          />
        </>
      )}
    </SafeAreaView>
  );
}

const styles = {
  container: 'flex flex-1 bg-white',
};
