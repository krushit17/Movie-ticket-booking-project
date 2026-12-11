import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const CITY_STORAGE_KEY = 'kruzx_selected_city';
const DEFAULT_CITIES = ['Ahmedabad', 'Mumbai', 'Delhi', 'Bengaluru'];

const CityContext = createContext(null);

export function CityProvider({ children }) {
    const [city, setCityState] = useState(() => localStorage.getItem(CITY_STORAGE_KEY) || 'Ahmedabad');
    const [cities, setCities] = useState(DEFAULT_CITIES);

    const refreshCities = () => {
        api.getTheatres()
            .then((data) => {
                if (data?.cities?.length > 0) {
                    setCities(data.cities);
                }
            })
            .catch(() => {});
    };

    useEffect(() => {
        refreshCities();
    }, []);

    const setCity = (nextCity) => {
        localStorage.setItem(CITY_STORAGE_KEY, nextCity);
        setCityState(nextCity);
    };

    return (
        <CityContext.Provider value={{ city, setCity, cities, refreshCities }}>
            {children}
        </CityContext.Provider>
    );
}

export function useCity() {
    const ctx = useContext(CityContext);
    if (!ctx) throw new Error('useCity must be used inside CityProvider');
    return ctx;
}
