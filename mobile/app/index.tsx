import { StyleSheet, Text, View } from 'react-native';
import { API_BASE_URL } from '@/api/client';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Gestor de Ensayos Musicales</Text>
      <Text style={styles.subtitle}>Hito 1: Infraestructura inicial lista</Text>
      <Text style={styles.caption}>API base: {API_BASE_URL}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
    color: '#111827',
  },
  subtitle: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 16,
  },
  caption: {
    fontSize: 12,
    color: '#6b7280',
  },
});
