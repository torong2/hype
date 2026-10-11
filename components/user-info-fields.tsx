'use client';
import { useState } from 'react';
import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import CountryCombobox from '@/components/country-combobox';
import PrivacyPolicyModal from '@/components/privacy-policy-modal';
import TermsOfServiceModal from '@/components/terms-of-service-modal';
import PrivacyPolicyContent from '@/components/privacy-policy-content';
import TermsOfServiceContent from '@/components/terms-of-service-content';
// 성별 '선택 안 함'은 서버가 이미 허용하는 'other' 값을 그대로 씀
const PREFER_NOT_TO_SAY = 'other';
export type UserInfoValues = {
    firstName: string;
    middleName: string;
    lastName: string;
    birthYear: string;
    birthMonth: string;
    birthDay: string;
    gender: string;
    country: string;
    termsAgreement: boolean;
};
export type UserInfoErrors = {
    firstName?: string;
    lastName?: string;
    birthYear?: string;
    birthMonth?: string;
    birthDay?: string;
    gender?: string;
    country?: string;
    phone?: string;
    termsAgreement?: string;
};
type Props = {
    values: UserInfoValues;
    errors: UserInfoErrors;
    phoneValue: string;
    onChange: (name: string, value: string | boolean) => void;
    onPhoneChange: (val: string) => void;
};
export default function UserInfoFields({ values, errors, phoneValue, onChange, onPhoneChange, }: Props) {
    const errorBorder = 'border-red-400 focus:border-red-500';
    const normalBorder = 'border-gray-200 focus:border-gray-900';
    const [showPrivacyModal, setShowPrivacyModal] = useState(false);
    const [showTermsModal, setShowTermsModal] = useState(false);
    // 이용약관과 개인정보처리방침 둘 다 동의해야 termsAgreement가 true, 바깥(onChange)에는 합친 값만 넘김
    const [tosAgreed, setTosAgreed] = useState(false);
    const [privacyAgreed, setPrivacyAgreed] = useState(false);
    function updateConsent(tos: boolean, privacy: boolean) {
        setTosAgreed(tos);
        setPrivacyAgreed(privacy);
        onChange('termsAgreement', tos && privacy);
    }
    return (<>
      
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Name <span className="text-red-500">*</span>
        </label>
        <div className="flex gap-2">
          <div className="flex-1 flex flex-col gap-1">
            <input name="firstName" value={values.firstName} onChange={(e) => onChange(e.target.name, e.target.value)} placeholder="First" className={`w-full border rounded-lg px-3 py-2 text-sm outline-none ${errors.firstName ? errorBorder : normalBorder}`}/>
            {errors.firstName && (<p className="text-xs text-red-500">{errors.firstName}</p>)}
          </div>
          <div className="flex-1">
            <input name="middleName" value={values.middleName} onChange={(e) => onChange(e.target.name, e.target.value)} placeholder="Middle (optional)" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-gray-900"/>
          </div>
          <div className="flex-1 flex flex-col gap-1">
            <input name="lastName" value={values.lastName} onChange={(e) => onChange(e.target.name, e.target.value)} placeholder="Last" className={`w-full border rounded-lg px-3 py-2 text-sm outline-none ${errors.lastName ? errorBorder : normalBorder}`}/>
            {errors.lastName && (<p className="text-xs text-red-500">{errors.lastName}</p>)}
          </div>
        </div>
      </div>

      
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Date of Birth <span className="text-red-500">*</span>
        </label>
        <div className="flex gap-2">
          <div className="flex-1 flex flex-col gap-1">
            <input name="birthYear" value={values.birthYear} onChange={(e) => onChange(e.target.name, e.target.value)} placeholder="Year" type="number" className={`w-full border rounded-lg px-3 py-2 text-sm outline-none ${errors.birthYear ? errorBorder : normalBorder}`}/>
            {errors.birthYear && (<p className="text-xs text-red-500">{errors.birthYear}</p>)}
          </div>
          <div className="flex-1 flex flex-col gap-1">
            <input name="birthMonth" value={values.birthMonth} onChange={(e) => onChange(e.target.name, e.target.value)} placeholder="Month" type="number" min={1} max={12} className={`w-full border rounded-lg px-3 py-2 text-sm outline-none ${errors.birthMonth ? errorBorder : normalBorder}`}/>
            {errors.birthMonth && (<p className="text-xs text-red-500">{errors.birthMonth}</p>)}
          </div>
          <div className="flex-1 flex flex-col gap-1">
            <input name="birthDay" value={values.birthDay} onChange={(e) => onChange(e.target.name, e.target.value)} placeholder="Day" type="number" min={1} max={31} className={`w-full border rounded-lg px-3 py-2 text-sm outline-none ${errors.birthDay ? errorBorder : normalBorder}`}/>
            {errors.birthDay && (<p className="text-xs text-red-500">{errors.birthDay}</p>)}
          </div>
        </div>
      </div>

      
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Gender <span className="text-gray-400 normal-case font-normal">(optional)</span>
        </label>
        <select name="gender" value={values.gender} onChange={(e) => onChange(e.target.name, e.target.value)} disabled={values.gender === PREFER_NOT_TO_SAY} className={`border rounded-lg px-3 py-2 text-sm outline-none bg-white disabled:bg-gray-100 disabled:text-gray-400 ${errors.gender ? errorBorder : normalBorder}`}>
          <option value="">Select Gender</option>
          <option value="male">Male</option>
          <option value="female">Female</option>
        </select>
        <div className="flex items-center gap-2 mt-1">
          <input type="checkbox" id="genderSkip" checked={values.gender === PREFER_NOT_TO_SAY} onChange={(e) => onChange('gender', e.target.checked ? PREFER_NOT_TO_SAY : '')} className="w-4 h-4 accent-gray-900"/>
          <label htmlFor="genderSkip" className="text-sm text-gray-600">
            Prefer not to say
          </label>
        </div>
        {errors.gender && (<p className="text-xs text-red-500">{errors.gender}</p>)}
      </div>

      
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Nationality <span className="text-red-500">*</span>
        </label>
        <CountryCombobox value={values.country} onChange={(code) => onChange('country', code)} placeholder="Select Nationality"/>
        {errors.country && (<p className="text-xs text-red-500">{errors.country}</p>)}
      </div>

      
      <div className="flex flex-col gap-1">
        <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
          Phone Number <span className="text-red-500">*</span>
        </label>
        <PhoneInput international defaultCountry="US" value={phoneValue} onChange={(val) => onPhoneChange(val ?? '')} className={`border rounded-lg px-3 py-2 text-sm ${errors.phone ? 'border-red-400' : 'border-gray-200'}`}/>
        {errors.phone && (<p className="text-xs text-red-500">{errors.phone}</p>)}
      </div>

      
      <div className="flex flex-col gap-4 border border-gray-200 rounded-lg p-4">
        <p className="text-sm font-semibold text-gray-800">Terms Agreement</p>

        
        <div className="flex items-center gap-2 pb-3 border-b border-gray-200">
          <input type="checkbox" id="allAgree" checked={tosAgreed && privacyAgreed} onChange={(e) => updateConsent(e.target.checked, e.target.checked)} className="w-4 h-4 accent-gray-900"/>
          <label htmlFor="allAgree" className="text-sm font-semibold text-gray-800">
            I agree to all of the following: Terms of Service, and Collection and Use of
            Personal Information.
          </label>
        </div>

        
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <input type="checkbox" id="tosAgree" checked={tosAgreed} onChange={(e) => updateConsent(e.target.checked, privacyAgreed)} className="w-4 h-4 accent-gray-900"/>
            <label htmlFor="tosAgree" className="text-sm text-gray-700">
              I agree to the Terms of Service{' '}
              <span className="text-red-500">(Required)</span>
            </label>
          </div>
          <div className="consent-preview-box">
            <TermsOfServiceContent />
          </div>
          <button type="button" onClick={() => setShowTermsModal(true)} className="self-start text-xs underline text-gray-500">
            View full text
          </button>
        </div>

        
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <input type="checkbox" id="privacyAgree" checked={privacyAgreed} onChange={(e) => updateConsent(tosAgreed, e.target.checked)} className="w-4 h-4 accent-gray-900"/>
            <label htmlFor="privacyAgree" className="text-sm text-gray-700">
              I agree to the Collection and Use of Personal Information{' '}
              <span className="text-red-500">(Required)</span>
            </label>
          </div>
          <div className="consent-preview-box">
            <PrivacyPolicyContent />
          </div>
          <button type="button" onClick={() => setShowPrivacyModal(true)} className="self-start text-xs underline text-gray-500">
            View full text
          </button>
        </div>

        {errors.termsAgreement && (<p className="text-xs text-red-500">{errors.termsAgreement}</p>)}
      </div>

      {showPrivacyModal && (<PrivacyPolicyModal onClose={() => setShowPrivacyModal(false)}/>)}
      {showTermsModal && (<TermsOfServiceModal onClose={() => setShowTermsModal(false)}/>)}
    </>);
}
