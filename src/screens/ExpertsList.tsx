// src/screens/ExpertsList.tsx
import React, { useEffect, useState } from 'react';
import { useIsDark } from '../context/PreferencesContext';
import { View, Text, StyleSheet, TextInput, FlatList, TouchableOpacity, Image, SafeAreaView} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import firestore from '@react-native-firebase/firestore';
import { ActivityIndicator } from 'react-native';
import { makePhoneCall } from '../utils/phone';
import useDoubleBackExit from '../utils/doubleBackService';

interface Expert {
  id: string;
  fullName: string;
  licenseId: string;
  phoneNumber: string;
  isAvailable: boolean;
}

interface ExpertCardProps {
  item: Expert;
  styles: ReturnType<typeof getStyles>;
  isDark: boolean;
  onCall: (phone: string) => void;
}

const ExpertCard = React.memo(({ item, styles, isDark, onCall }: ExpertCardProps) => (
  <View style={styles.card}>
    <View style={styles.cardTop}>
      <View style={styles.left}>
        <View style={{ marginLeft: 12, flex: 1 }}>
          <Text style={styles.name}>{item.fullName}</Text>
          <Text style={styles.role}>Traffic Accident Inspector</Text>
          <Text style={styles.license}>License: {item.licenseId}</Text>
        </View>
      </View>
    </View>

    <View style={styles.cardBottom}>
      <View
        style={[
          styles.statusPill,
          { backgroundColor: item.isAvailable ? 'rgba(72,187,120,0.1)' : 'rgba(229,62,62,0.08)' },
        ]}
      >
        <View
          style={[
            styles.statusDot,
            { backgroundColor: item.isAvailable ? '#48BB78' : '#E53E3E' },
          ]}
        />
        <Text
          style={[
            styles.statusText,
            { color: item.isAvailable ? '#48BB78' : '#E53E3E' },
          ]}
        >
          {item.isAvailable ? 'Available Now' : 'Currently Busy'}
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.callBtn, item.isAvailable ? styles.callEnabled : styles.callDisabled]}
        disabled={!item.isAvailable}
        onPress={() => onCall(item.phoneNumber)}
        activeOpacity={0.85}
      >
        <MaterialIcons
          name="phone"
          size={16}
          color={!item.isAvailable && isDark ? '#94A3B8' : '#fff'}
        />
        <Text
          style={[
            styles.callBtnText,
            !item.isAvailable && isDark && styles.callBtnTextDisabled,
          ]}
        >
          {' '}Call
        </Text>
      </TouchableOpacity>
    </View>
  </View>
));

const ExpertsList: React.FC = () => {
  const [experts, setExperts] = useState<Expert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const isDark = useIsDark();

  const styles = React.useMemo(() => getStyles(isDark), [isDark]);

  useDoubleBackExit();

  useEffect(() => {
    let isMounted = true;
    let verifiedLoaded = false;
    let expertsLoaded = false;

    const verifiedMap = new Map<string, any>();
    const expertsMap = new Map<string, { id: string; data: any }>();

    const syncExperts = () => {
      if (!isMounted || !verifiedLoaded || !expertsLoaded) return;

      const results: Expert[] = [];
      verifiedMap.forEach((verifiedData, licenseId) => {
        const expertEntry = expertsMap.get(licenseId);
        if (!expertEntry) return;

        const authStatus =
          verifiedData.authorizationStatus || expertEntry.data.authorizationStatus;
        // Syndicate authorization enforcement: omit suspended or revoked experts live
        if (authStatus === 'suspended' || authStatus === 'revoked') {
          return;
        }

        results.push({
          id: expertEntry.id,
          fullName: verifiedData.fullName,
          licenseId,
          phoneNumber: verifiedData.phoneNumber,
          isAvailable: expertEntry.data.isAvailable ?? false,
        });
      });

      setExperts(results);
      setError('');
      setLoading(false);
    };

    setLoading(true);

    const unsubscribeVerified = firestore()
      .collection('verifiedExperts')
      .where('isRegistered', '==', true)
      .onSnapshot(
        (snapshot) => {
          verifiedMap.clear();
          snapshot.docs.forEach((doc) => {
            verifiedMap.set(doc.id, doc.data());
          });
          verifiedLoaded = true;
          syncExperts();
        },
        (e) => {
          console.error('Failed to listen to verifiedExperts', e);
          if (isMounted) {
            setError('Failed to load experts');
            setLoading(false);
          }
        }
      );

    const unsubscribeExperts = firestore()
      .collection('experts')
      .onSnapshot(
        (snapshot) => {
          expertsMap.clear();
          snapshot.docs.forEach((doc) => {
            const data = doc.data();
            const verifiedId = data?.verifiedRef?.id;
            if (verifiedId) {
              expertsMap.set(verifiedId, { id: doc.id, data });
            }
          });
          expertsLoaded = true;
          syncExperts();
        },
        (e) => {
          console.error('Failed to listen to experts', e);
          if (isMounted) {
            setError('Failed to load experts');
            setLoading(false);
          }
        }
      );

    return () => {
      isMounted = false;
      unsubscribeVerified();
      unsubscribeExperts();
    };
  }, []);

  const filteredExperts = React.useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return experts;

    return experts.filter(expert =>
      expert.fullName.toLowerCase().includes(q) ||
      expert.licenseId.toLowerCase().includes(q) ||
      expert.phoneNumber.toLowerCase().includes(q)
    );
  }, [experts, search]);

  const handleCall = React.useCallback((phoneNumber: string) => {
    makePhoneCall(phoneNumber);
  }, []);

  const renderInspector = React.useCallback(
    ({ item }: { item: Expert }) => (
      <ExpertCard item={item} styles={styles} isDark={isDark} onCall={handleCall} />
    ),
    [styles, isDark, handleCall]
  );

  if (loading) {
    return (
      <View style={[styles.safe, styles.loadingScreen]}>
        <ActivityIndicator size="large" color={isDark ? '#63B3ED' : '#102C7E'} />
      </View>
    );
  }

  return (
    <View style={styles.safe}>
      <View style={styles.searchContainer}>
        <View style={styles.searchBox}>
          <MaterialIcons name="search" size={20} color="#A0AEC0" />
          <TextInput
            placeholder="Search traffic experts..."
            placeholderTextColor="#A0AEC0"
            value={search}
            onChangeText={setSearch}
            style={styles.searchInput}
          />
        </View>
      </View>

      <View style={styles.verifiedHeader}>
        <View style={styles.verifiedIcon}>
          <MaterialIcons name="verified-user" size={16} color="#fff" />
        </View>
        <Text style={styles.verifiedText}>All experts are certified by Traffic Experts Syndicate</Text>
      </View>

      {error ? (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredExperts}
          keyExtractor={(item) => item.licenseId}
          contentContainerStyle={{ padding: 16 }}
          renderItem={renderInspector}
          initialNumToRender={8}
          maxToRenderPerBatch={10}
          windowSize={5}
          ListEmptyComponent={
            <View style={styles.noDataFound}>
              <Text style={styles.noDataFoundText}>
                No experts found
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
};

export default ExpertsList;

const getStyles = (isDark: boolean) => StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: isDark ? '#0A0A0F' : '#fff'
  },
  loadingScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: isDark ? '#0A0A0F' : '#fff'
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  errorText: {
    textAlign: 'center',
    fontSize: 18,
    color: isDark ? '#FC8181' : '#E53E3E',
    fontFamily: 'Outfit-Medium',
    marginTop: 16,
  },
  searchContainer: {
    padding: 16,
    backgroundColor: isDark ? '#0A0A0F' : '#fff',
    borderBottomWidth: 1,
    borderBottomColor: isDark ? '#2D2D3A' : 'transparent',
    elevation: isDark ? 0 : 2,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    backgroundColor: isDark ? '#1A1A24' : '#F7FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: isDark ? '#2D2D3A' : '#E2E8F0',
    height: 48,
  },
  searchInput: {
    marginLeft: 12,
    flex: 1,
    color: isDark ? '#F7FAFC' : '#2D3748',
    fontFamily: 'Outfit-Regular',
    fontSize: 15,
  },
  listContent: {
    padding: 16,
  },
  verifiedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: isDark ? 'rgba(72,187,120,0.08)' : '#F0FFF4',
    borderBottomWidth: 1,
    borderBottomColor: isDark ? 'rgba(72,187,120,0.15)' : 'rgba(72,187,120,0.1)',
    display: "none"
  },
  verifiedIcon: {
    backgroundColor: isDark ? '#68D391' : '#48BB78',
    padding: 6,
    borderRadius: 12,
    marginRight: 8
  },
  verifiedText: {
    flex: 1,
    color: isDark ? '#E2E8F0' : '#2D3748',
    fontWeight: '500',
    fontFamily: 'Outfit-Regular',
    fontSize: 13,
  },
  noDataFound: {
    height: 400,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 50,
  },
  noDataFoundText: {
    fontSize: 18,
    color: isDark ? '#E2E8F0' : '#2D3748',
    fontFamily: 'Outfit-Medium',
    marginTop: 16,
  },
  noDataFoundSubText: {
    fontSize: 14,
    color: isDark ? '#94A3B8' : '#718096',
    fontFamily: 'Outfit-Regular',
    marginTop: 8,
  },
  card: {
    marginBottom: 16,
    backgroundColor: isDark ? '#1A1A24' : '#fff',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: isDark ? '#2D2D3A' : '#E2E8F0',
    overflow: 'hidden',
    shadowColor: isDark ? '#8B5CF6' : '#000',
    shadowOpacity: isDark ? 0.1 : 0.05,
    shadowRadius: 10,
    elevation: isDark ? 0 : 2,
  },
  cardTop: {
    padding: 16
  },
  left: {
    flexDirection: 'row',
    alignItems: 'flex-start'
  },
  avatarCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: isDark ? 'rgba(139,92,246,0.12)' : 'rgba(102,126,234,0.08)',
    alignItems: 'center',
    justifyContent: 'center'
  },
  name: {
    fontSize: 18,
    fontWeight: '600',
    color: isDark ? '#F7FAFC' : '#2D3748',
    fontFamily: 'Outfit-Medium'
  },
  role: {
    fontSize: 14,
    color: isDark ? '#63B3ED' : '#667EEA',
    fontWeight: '500',
    marginTop: 4,
    fontFamily: 'Outfit-Medium'
  },
  license: {
    fontSize: 13,
    color: isDark ? '#94A3B8' : '#718096',
    marginTop: 8,
    fontFamily: 'Outfit-Regular'
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: isDark ? '#0A0A0F' : '#F7FAFC',
    borderTopWidth: 1,
    borderTopColor: isDark ? '#2D2D3A' : 'transparent',
    borderBottomLeftRadius: 16,
    borderBottomRightRadius: 16
  },
  statusPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center'
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3
  },
  statusText: {
    marginLeft: 8,
    fontSize: 12,
    fontWeight: '500',
    fontFamily: 'Outfit-Medium',
  },
  callBtn: {
    marginLeft: 'auto',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center'
  },
  callEnabled: {
    backgroundColor: isDark ? '#2F855A' : '#48BB78',
    borderWidth: isDark ? 1 : 0,
    borderColor: isDark ? 'rgba(104, 211, 145, 0.35)' : 'transparent',
  },
  callDisabled: {
    backgroundColor: isDark ? '#2D3748' : '#d6d6d6ff',
  },
  callBtnText: {
    color: '#fff',
    fontWeight: '600',
    fontFamily: 'Outfit-Medium',
    fontSize: 14,
  },
  callBtnTextDisabled: {
    color: '#94A3B8',
  },
});