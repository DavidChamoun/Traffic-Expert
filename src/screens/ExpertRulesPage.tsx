// src/screens/ExpertRulesPage.tsx
import React, { useRef, useState } from 'react';
import { useIsDark } from '../context/PreferencesContext';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import Pdf from 'react-native-pdf';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import ScreenHeader from '../components/ScreenHeader';
import StateView from '../components/StateView';
import { getRulesPdfSource } from '../services/rulesDocumentService';

const ExpertRulesPage: React.FC = () => {
  const isDark = useIsDark();
  const styles = React.useMemo(() => getStyles(isDark), [isDark]);

  const pdfRef = useRef<any>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [scale, setScale] = useState(1.0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const source = React.useMemo(() => getRulesPdfSource(), []);

  const handleZoomIn = () => {
    setScale(prev => Math.min(3.0, Number((prev + 0.25).toFixed(2))));
  };

  const handleZoomOut = () => {
    setScale(prev => Math.max(1.0, Number((prev - 0.25).toFixed(2))));
  };

  const handlePageJump = (delta: number) => {
    if (!pdfRef.current || totalPages <= 0) return;
    const next = Math.max(1, Math.min(totalPages, currentPage + delta));
    pdfRef.current.setPage(next);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title="Expert Rules & Regulations" />

      {loadError ? (
        <StateView
          type="error"
          icon="picture-as-pdf"
          title="Document Not Available"
          message={loadError}
          onRetry={() => {
            setLoadError(null);
            setReloadKey(k => k + 1);
          }}
        />
      ) : (
        <View style={styles.viewerWrap}>
          <Pdf
            key={reloadKey}
            ref={pdfRef}
            source={source}
            scale={scale}
            minScale={1.0}
            maxScale={3.0}
            enablePaging={false}
            spacing={8}
            fitPolicy={0}
            style={styles.pdf}
            renderActivityIndicator={() => (
              <ActivityIndicator
                size="large"
                color={isDark ? '#63B3ED' : '#102C7E'}
              />
            )}
            onLoadComplete={numberOfPages => {
              setTotalPages(numberOfPages);
              setLoadError(null);
            }}
            onPageChanged={page => {
              setCurrentPage(page);
            }}
            onError={err => {
              console.warn('PDF load error:', err);
              setLoadError(
                'Unable to open the official rules PDF. Make sure expert_rules.pdf is bundled in the app assets.'
              );
            }}
          />

          {/* Floating Bottom Controls */}
          {totalPages > 0 && (
            <View style={styles.controlsBar}>
              <TouchableOpacity
                style={styles.ctrlBtn}
                onPress={() => handlePageJump(-1)}
                disabled={currentPage <= 1}
              >
                <MaterialIcons
                  name="chevron-left"
                  size={22}
                  color={
                    currentPage <= 1
                      ? '#94A3B8'
                      : isDark
                      ? '#F7FAFC'
                      : '#102C7E'
                  }
                />
              </TouchableOpacity>

              <Text style={styles.pagePill}>
                Page {currentPage} of {totalPages}
              </Text>

              <TouchableOpacity
                style={styles.ctrlBtn}
                onPress={() => handlePageJump(1)}
                disabled={currentPage >= totalPages}
              >
                <MaterialIcons
                  name="chevron-right"
                  size={22}
                  color={
                    currentPage >= totalPages
                      ? '#94A3B8'
                      : isDark
                      ? '#F7FAFC'
                      : '#102C7E'
                  }
                />
              </TouchableOpacity>

              <View style={styles.divider} />

              <TouchableOpacity
                style={styles.ctrlBtn}
                onPress={handleZoomOut}
                disabled={scale <= 1.0}
              >
                <MaterialIcons
                  name="zoom-out"
                  size={20}
                  color={scale <= 1.0 ? '#94A3B8' : isDark ? '#F7FAFC' : '#102C7E'}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.ctrlBtn}
                onPress={handleZoomIn}
                disabled={scale >= 3.0}
              >
                <MaterialIcons
                  name="zoom-in"
                  size={20}
                  color={scale >= 3.0 ? '#94A3B8' : isDark ? '#F7FAFC' : '#102C7E'}
                />
              </TouchableOpacity>
            </View>
          )}
        </View>
      )}
    </SafeAreaView>
  );
};

export default ExpertRulesPage;

const getStyles = (isDark: boolean) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: isDark ? '#0A0A0F' : '#F8FAFC',
    },
    headerPageCount: {
      fontSize: 12,
      fontFamily: 'Outfit-Medium',
      color: isDark ? '#94A3B8' : '#718096',
    },
    viewerWrap: {
      flex: 1,
      position: 'relative',
    },
    pdf: {
      flex: 1,
      backgroundColor: isDark ? '#0A0A0F' : '#E2E8F0',
    },
    controlsBar: {
      position: 'absolute',
      bottom: 18,
      alignSelf: 'center',
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 999,
      backgroundColor: isDark ? 'rgba(20,20,31,0.95)' : 'rgba(255,255,255,0.96)',
      borderWidth: 1,
      borderColor: isDark ? '#2D2D3A' : '#E2E8F0',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.16,
      shadowRadius: 8,
      elevation: 6,
      gap: 6,
    },
    ctrlBtn: {
      padding: 4,
    },
    pagePill: {
      fontSize: 12,
      fontFamily: 'Outfit-Medium',
      color: isDark ? '#F7FAFC' : '#2D3748',
      paddingHorizontal: 4,
    },
    divider: {
      width: 1,
      height: 18,
      backgroundColor: isDark ? '#2D2D3A' : '#CBD5E1',
      marginHorizontal: 4,
    },
  });
