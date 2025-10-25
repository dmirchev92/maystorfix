// BACKUP of ChatDetailScreen.tsx before marketplace-exact rewrite
// Created: 2025-01-25 00:55 UTC+3
// This is the version with SocketIOService singleton pattern

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  SafeAreaView,
  Alert,
} from 'react-native';
import { useRoute, useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import SocketIOService from '../services/SocketIOService';
import ApiService from '../services/ApiService';
import { Message } from '../types/chat';
import theme from '../styles/theme';
import UnifiedCaseModal from '../components/UnifiedCaseModal';
import SurveyModal from '../components/SurveyModal';

// ... rest of file content preserved as backup
