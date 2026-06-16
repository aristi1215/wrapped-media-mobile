import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Image,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';

import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/store/authStore';
import { useDriverStore } from '@/store/driverStore';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { MultiSelect } from '@/components/ui/MultiSelect';
import { Stepper } from '@/components/ui/Stepper';
import { StepIndicator } from '@/components/StepIndicator';
import { Colors, Spacing, Typography, Radius } from '@/constants/theme';
import { WRAPPED_MEDIA_CITIES } from '@/constants/cities';
import { formatPhone } from '@/lib/utils';
import type { GigPlatform } from '@/types/database';

const TOTAL_STEPS = 4;

const GIG_PLATFORMS = [
  { label: 'Uber', value: 'uber', icon: 'car-outline' as const },
  { label: 'DoorDash', value: 'doordash', icon: 'bicycle-outline' as const },
  { label: 'Skip the Dishes', value: 'skip', icon: 'fast-food-outline' as const },
  { label: 'Lyft', value: 'lyft', icon: 'car-sport-outline' as const },
  { label: 'Other', value: 'other', icon: 'ellipsis-horizontal-outline' as const },
];

const YEAR_OPTIONS = Array.from({ length: 2026 - 2010 + 1 }, (_, i) => ({
  label: String(2026 - i),
  value: String(2026 - i),
}));

interface FormData {
  fullName: string;
  email: string;
  phone: string;
  city: string;
  gigPlatforms: string[];
  vehicleMake: string;
  vehicleModel: string;
  vehicleYear: string;
  vehicleColor: string;
  avgDailyHours: number;
  vehiclePhotoUri: string | null;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  city?: string;
  gigPlatforms?: string;
  vehicleMake?: string;
  vehicleModel?: string;
  vehicleYear?: string;
  vehicleColor?: string;
}

export default function OnboardingScreen() {
  const { session } = useAuthStore();
  const { setDriver } = useDriverStore();
  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  const [form, setForm] = useState<FormData>({
    fullName: '',
    email: session?.user?.email || '',
    phone: '',
    city: '',
    gigPlatforms: [],
    vehicleMake: '',
    vehicleModel: '',
    vehicleYear: '2022',
    vehicleColor: '',
    avgDailyHours: 4,
    vehiclePhotoUri: null,
  });

  function update<K extends keyof FormData>(key: K, value: FormData[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function togglePlatform(platform: string) {
    const current = form.gigPlatforms;
    const updated = current.includes(platform)
      ? current.filter((p) => p !== platform)
      : [...current, platform];
    update('gigPlatforms', updated);
  }

  function validateStep(): boolean {
    const e: FormErrors = {};
    if (step === 0) {
      if (!form.fullName.trim()) e.fullName = 'Full name is required';
      if (!form.email.trim()) e.email = 'Email is required';
      else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Enter a valid email';
      if (!form.phone.trim()) e.phone = 'Phone number is required';
      else if (form.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a valid 10-digit phone number';
      if (!form.city) e.city = 'Please select your city';
    }
    if (step === 1) {
      if (form.gigPlatforms.length === 0) e.gigPlatforms = 'Select at least one platform';
    }
    if (step === 2) {
      if (!form.vehicleMake.trim()) e.vehicleMake = 'Vehicle make is required';
      if (!form.vehicleModel.trim()) e.vehicleModel = 'Vehicle model is required';
      if (!form.vehicleYear) e.vehicleYear = 'Select your vehicle year';
      if (!form.vehicleColor.trim()) e.vehicleColor = 'Vehicle color is required';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  function handleNext() {
    if (!validateStep()) return;
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
    } else {
      handleSubmit();
    }
  }

  async function pickVehiclePhoto() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      update('vehiclePhotoUri', result.assets[0].uri);
    }
  }

  async function takeVehiclePhoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Camera access is needed to photograph your vehicle.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      update('vehiclePhotoUri', result.assets[0].uri);
    }
  }

  async function uploadVehiclePhoto(userId: string): Promise<string | null> {
    if (!form.vehiclePhotoUri) return null;
    try {
      const ext = form.vehiclePhotoUri.split('.').pop() || 'jpg';
      const path = `${userId}/vehicle.${ext}`;
      const response = await fetch(form.vehiclePhotoUri);
      const blob = await response.blob();
      const { error } = await supabase.storage
        .from('vehicle-photos')
        .upload(path, blob, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from('vehicle-photos').getPublicUrl(path);
      return data.publicUrl;
    } catch (err) {
      console.error('Photo upload error:', err);
      return null;
    }
  }

  async function handleSubmit() {
    if (!session?.user) return;
    setSubmitting(true);
    try {
      const photoUrl = await uploadVehiclePhoto(session.user.id);
      const { data, error } = await supabase
        .from('drivers')
        .insert({
          user_id: session.user.id,
          full_name: form.fullName.trim(),
          email: form.email.trim(),
          phone: form.phone.replace(/\D/g, ''),
          city: form.city,
          gig_platforms: form.gigPlatforms as GigPlatform[],
          vehicle_make: form.vehicleMake.trim(),
          vehicle_model: form.vehicleModel.trim(),
          vehicle_year: parseInt(form.vehicleYear, 10),
          vehicle_color: form.vehicleColor.trim(),
          vehicle_photo_url: photoUrl,
          avg_daily_hours: form.avgDailyHours,
          status: 'pending',
        })
        .select()
        .single();

      if (error) throw error;
      setDriver(data);
      router.replace('/(app)/pending');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      Alert.alert('Submission Failed', message);
    } finally {
      setSubmitting(false);
    }
  }

  const cityOptions = WRAPPED_MEDIA_CITIES.map((c) => ({ label: c, value: c }));

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.topBar}>
          {step > 0 ? (
            <TouchableOpacity onPress={() => setStep((s) => s - 1)} style={styles.backBtn}>
              <Ionicons name="arrow-back" size={22} color={Colors.text} />
            </TouchableOpacity>
          ) : (
            <View style={styles.backBtn} />
          )}
          <Text style={styles.stepLabel}>Step {step + 1} of {TOTAL_STEPS}</Text>
          <View style={styles.backBtn} />
        </View>

        <StepIndicator totalSteps={TOTAL_STEPS} currentStep={step} />

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {step === 0 && (
            <View>
              <Text style={styles.stepTitle}>Personal Info</Text>
              <Text style={styles.stepSubtitle}>Tell us a bit about yourself so we can match you with the right campaigns.</Text>
              <Input
                label="Full name"
                placeholder="Jane Smith"
                leftIcon="person-outline"
                value={form.fullName}
                onChangeText={(v) => update('fullName', v)}
                error={errors.fullName}
              />
              <Input
                label="Email address"
                placeholder="jane@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                leftIcon="mail-outline"
                value={form.email}
                onChangeText={(v) => update('email', v)}
                error={errors.email}
              />
              <Input
                label="Phone number"
                placeholder="(416) 555-0123"
                keyboardType="phone-pad"
                leftIcon="call-outline"
                value={form.phone}
                onChangeText={(v) => update('phone', formatPhone(v))}
                error={errors.phone}
                maxLength={14}
              />
              <Select
                label="Your city"
                placeholder="Select your city"
                options={cityOptions}
                value={form.city}
                onChange={(v) => update('city', v)}
                error={errors.city}
              />
            </View>
          )}

          {step === 1 && (
            <View>
              <Text style={styles.stepTitle}>Gig Platforms</Text>
              <Text style={styles.stepSubtitle}>Which platforms do you drive for? Select all that apply.</Text>
              <MultiSelect
                options={GIG_PLATFORMS}
                selected={form.gigPlatforms}
                onToggle={togglePlatform}
                error={errors.gigPlatforms}
              />
              <View style={styles.infoCard}>
                <Ionicons name="information-circle-outline" size={16} color={Colors.info} />
                <Text style={styles.infoText}>
                  We partner with all major platforms. Your app selection doesn't restrict which campaigns you can join.
                </Text>
              </View>
            </View>
          )}

          {step === 2 && (
            <View>
              <Text style={styles.stepTitle}>Your Vehicle</Text>
              <Text style={styles.stepSubtitle}>We need your vehicle details to match you with compatible wrap sizes and designs.</Text>
              <View style={styles.row}>
                <Input
                  label="Make"
                  placeholder="Toyota"
                  leftIcon="car-outline"
                  value={form.vehicleMake}
                  onChangeText={(v) => update('vehicleMake', v)}
                  error={errors.vehicleMake}
                  containerStyle={styles.halfInput}
                />
                <Input
                  label="Model"
                  placeholder="Corolla"
                  value={form.vehicleModel}
                  onChangeText={(v) => update('vehicleModel', v)}
                  error={errors.vehicleModel}
                  containerStyle={styles.halfInput}
                />
              </View>
              <View style={styles.row}>
                <View style={styles.halfInput}>
                  <Select
                    label="Year"
                    placeholder="2022"
                    options={YEAR_OPTIONS}
                    value={form.vehicleYear}
                    onChange={(v) => update('vehicleYear', v)}
                    error={errors.vehicleYear}
                  />
                </View>
                <Input
                  label="Color"
                  placeholder="White"
                  leftIcon="color-palette-outline"
                  value={form.vehicleColor}
                  onChangeText={(v) => update('vehicleColor', v)}
                  error={errors.vehicleColor}
                  containerStyle={styles.halfInput}
                />
              </View>
            </View>
          )}

          {step === 3 && (
            <View>
              <Text style={styles.stepTitle}>Almost Done!</Text>
              <Text style={styles.stepSubtitle}>A few final details and you'll be ready to apply for campaigns.</Text>

              <Stepper
                label="Average daily driving hours"
                value={form.avgDailyHours}
                min={1}
                max={12}
                unit="h/day"
                onChange={(v) => update('avgDailyHours', v)}
              />

              <Text style={styles.photoLabel}>Vehicle photo</Text>
              <Text style={styles.photoHint}>Exterior photo of your vehicle helps us confirm wrap compatibility.</Text>

              {form.vehiclePhotoUri ? (
                <View style={styles.photoPreviewWrapper}>
                  <Image source={{ uri: form.vehiclePhotoUri }} style={styles.photoPreview} />
                  <TouchableOpacity
                    style={styles.photoRemoveBtn}
                    onPress={() => update('vehiclePhotoUri', null)}
                  >
                    <Ionicons name="close-circle" size={28} color={Colors.error} />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.photoButtons}>
                  <TouchableOpacity style={styles.photoBtn} onPress={takeVehiclePhoto}>
                    <Ionicons name="camera-outline" size={24} color={Colors.primary} />
                    <Text style={styles.photoBtnText}>Take Photo</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.photoBtn} onPress={pickVehiclePhoto}>
                    <Ionicons name="images-outline" size={24} color={Colors.textSecondary} />
                    <Text style={[styles.photoBtnText, { color: Colors.textSecondary }]}>
                      Choose from Library
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              <View style={styles.summaryCard}>
                <Text style={styles.summaryTitle}>Application Summary</Text>
                <SummaryRow label="Name" value={form.fullName} />
                <SummaryRow label="City" value={form.city} />
                <SummaryRow label="Vehicle" value={`${form.vehicleYear} ${form.vehicleMake} ${form.vehicleModel}`} />
                <SummaryRow label="Platforms" value={form.gigPlatforms.map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(', ')} />
              </View>
            </View>
          )}
        </ScrollView>

        <View style={styles.footer}>
          <Button
            onPress={handleNext}
            size="lg"
            loading={submitting}
          >
            {step === TOTAL_STEPS - 1 ? 'Submit Application' : 'Continue'}
          </Button>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue} numberOfLines={1}>{value || '—'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabel: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  stepTitle: {
    fontSize: Typography['2xl'],
    fontWeight: '700',
    color: Colors.text,
    marginBottom: Spacing.xs,
    letterSpacing: -0.5,
  },
  stepSubtitle: {
    fontSize: Typography.base,
    color: Colors.textSecondary,
    marginBottom: Spacing.xl,
    lineHeight: 22,
  },
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  halfInput: {
    flex: 1,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.infoBg,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: `${Colors.info}30`,
    marginTop: Spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: Typography.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  photoLabel: {
    fontSize: Typography.base,
    fontWeight: '500',
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
  },
  photoHint: {
    fontSize: Typography.xs,
    color: Colors.textMuted,
    marginBottom: Spacing.md,
  },
  photoButtons: {
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  photoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    backgroundColor: Colors.surfaceElevated,
  },
  photoBtnText: {
    fontSize: Typography.base,
    color: Colors.primary,
    fontWeight: '500',
  },
  photoPreviewWrapper: {
    position: 'relative',
    marginBottom: Spacing.xl,
  },
  photoPreview: {
    width: '100%',
    height: 200,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceElevated,
  },
  photoRemoveBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  summaryCard: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.surfaceBorder,
    marginTop: Spacing.lg,
  },
  summaryTitle: {
    fontSize: Typography.sm,
    fontWeight: '700',
    color: Colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.xs,
  },
  summaryLabel: {
    fontSize: Typography.sm,
    color: Colors.textSecondary,
  },
  summaryValue: {
    fontSize: Typography.sm,
    color: Colors.text,
    fontWeight: '500',
    maxWidth: '60%',
    textAlign: 'right',
  },
  footer: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
    borderTopWidth: 1,
    borderTopColor: Colors.surfaceBorder,
  },
});
