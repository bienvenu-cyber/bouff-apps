import { tr } from '../../utils/tr'
// components/ErrorBoundary.js
import React, { Component } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { captureException } from '../../utils/crashReporter';
import { logScreenCrash } from '../../bouff/crashLog';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
    };
  }

  static getDerivedStateFromError(error) {
    if (__DEV__) console.log(error)
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    if (__DEV__) console.log('ErrorBoundary caught an error', error, info);
    // Report the crash so production failures are visible to the team (QUAL-011).
    captureException(error, { componentStack: info?.componentStack });
    // BOUFF : la cause exacte part dans la base pour pouvoir corriger sans le téléphone.
    logScreenCrash(this.props.name, error, info?.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.container}>
          <Text style={styles.title}>{tr('Un souci est survenu.', 'Something went wrong.')}</Text>
          <Text style={styles.message}>{tr('Cet écran n’a pas pu s’afficher. Réessayez.', 'We could not load this screen. Please try again.')}</Text>
          <Text style={styles.detail} selectable numberOfLines={4}>
            {String(this.state.error?.message || this.state.error || '').slice(0, 220)}
          </Text>

          <TouchableOpacity onPress={this.handleReset} style={styles.button}>
            <Text style={styles.buttonText}>{tr('Réessayer', 'Try Again')}</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF7A1A',
  },
  message: {
    fontSize: 14,
    textAlign: 'center',
    color: '#333',
  },
  detail: {
    fontSize: 11,
    textAlign: 'center',
    color: '#888',
  },
  button: {
    backgroundColor: '#FF7A1A',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  buttonText: {
    color: '#FFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
});
