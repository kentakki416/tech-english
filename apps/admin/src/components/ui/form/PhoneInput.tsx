"use client"
import React, { useState } from "react"

interface CountryCode {
  code: string;
  label: string;
}

interface PhoneInputProps {
  countries: CountryCode[];
  placeholder?: string;
  onChange?: (phoneNumber: string) => void;
  selectPosition?: "start" | "end";
}

/**
 * 国番号の選択と電話番号の入力欄。国を選ぶと番号をその国番号に置き換え、番号が変わるたびに onChange に渡す。selectPosition で国の選択を左右どちらに置くかを変える
 */
export default function PhoneInput({
  countries,
  placeholder = "+1 (555) 000-0000",
  onChange,
  selectPosition = "start",
}: PhoneInputProps) {
  const [selectedCountry, setSelectedCountry] = useState<string>("US")
  const [phoneNumber, setPhoneNumber] = useState<string>("+1")

  const dialCodesByCountry: Record<string, string> = countries.reduce(
    (dialCodes, { code, label }) => ({ ...dialCodes, [code]: label }),
    {}
  )

  /**
   * 国を選び、電話番号をその国番号に置き換えて onChange に渡す
   */
  const selectCountry = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const nextCountry = event.target.value
    setSelectedCountry(nextCountry)
    setPhoneNumber(dialCodesByCountry[nextCountry])
    if (onChange) {
      onChange(dialCodesByCountry[nextCountry])
    }
  }

  /**
   * 入力した電話番号を覚えて onChange に渡す
   */
  const changePhoneNumber = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextPhoneNumber = event.target.value
    setPhoneNumber(nextPhoneNumber)
    if (onChange) {
      onChange(nextPhoneNumber)
    }
  }

  return (
    <div className="relative flex">
      {selectPosition === "start" && (
        <div className="absolute">
          <select
            value={selectedCountry}
            onChange={selectCountry}
            className="appearance-none bg-none rounded-l-lg border-0 border-r border-gray-200 bg-transparent py-3 pl-3.5 pr-8 leading-tight text-gray-700 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:text-gray-400"
          >
            {countries.map((country) => (
              <option
                key={country.code}
                value={country.code}
                className="text-gray-700 dark:bg-gray-900 dark:text-gray-400"
              >
                {country.code}
              </option>
            ))}
          </select>
          <div className="absolute inset-y-0 flex items-center text-gray-700 pointer-events-none bg-none right-3 dark:text-gray-400">
            <svg
              className="stroke-current"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M4.79175 7.396L10.0001 12.6043L15.2084 7.396"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      )}

      <input
        type="tel"
        value={phoneNumber}
        onChange={changePhoneNumber}
        placeholder={placeholder}
        className={`h-11 w-full ${
          selectPosition === "start" ? "pl-[84px]" : "pr-[84px]"
        } rounded-lg border border-gray-300 bg-transparent py-3 px-4 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:placeholder:text-white/30 dark:focus:border-brand-800`}
      />

      {selectPosition === "end" && (
        <div className="absolute right-0">
          <select
            value={selectedCountry}
            onChange={selectCountry}
            className="appearance-none bg-none rounded-r-lg border-0 border-l border-gray-200 bg-transparent py-3 pl-3.5 pr-8 leading-tight text-gray-700 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-800 dark:text-gray-400"
          >
            {countries.map((country) => (
              <option
                key={country.code}
                value={country.code}
                className="text-gray-700 dark:bg-gray-900 dark:text-gray-400"
              >
                {country.code}
              </option>
            ))}
          </select>
          <div className="absolute inset-y-0 flex items-center text-gray-700 pointer-events-none right-3 dark:text-gray-400">
            <svg
              className="stroke-current"
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M4.79175 7.396L10.0001 12.6043L15.2084 7.396"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      )}
    </div>
  )
}
