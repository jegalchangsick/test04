
// 경기도 주요 시/군의 격자 좌표 (기상청 격자 좌표계)
const GRID_COORDINATES = {
    '수원시': { nx: 60, ny: 121 },
    '성남시': { nx: 62, ny: 123 },
    '안양시': { nx: 59, ny: 123 },
    '안산시': { nx: 58, ny: 121 },
    '용인시': { nx: 64, ny: 119 },
    '부천시': { nx: 57, ny: 125 },
    '화성시': { nx: 57, ny: 119 },
    '평택시': { nx: 62, ny: 114 },
    '고양시': { nx: 57, ny: 128 },
    '의정부시': { nx: 61, ny: 130 },
    '시흥시': { nx: 57, ny: 123 },
    '김포시': { nx: 55, ny: 128 },
    '광주시': { nx: 65, ny: 123 },
    '광명시': { nx: 58, ny: 125 },
    '군포시': { nx: 59, ny: 122 },
    '하남시': { nx: 64, ny: 124 },
    '오산시': { nx: 62, ny: 118 },
    '이천시': { nx: 68, ny: 121 },
    '안성시': { nx: 65, ny: 115 },
    '의왕시': { nx: 60, ny: 122 },
    '파주시': { nx: 56, ny: 131 },
    '양주시': { nx: 61, ny: 131 },
    '동두천시': { nx: 61, ny: 134 },
    '과천시': { nx: 60, ny: 124 },
    '구리시': { nx: 62, ny: 127 },
    '남양주시': { nx: 64, ny: 128 },
    '포천시': { nx: 64, ny: 134 },
    '가평군': { nx: 69, ny: 133 },
    '연천군': { nx: 61, ny: 138 }
};

// API 설정
const API_KEY = '6DUppKX7BpSWndd1UIx8DOmCuOgRWIIIzsozIzWmfxEXf7vMC3qLxiMan6FI1bRkv5w09ddNzC%2FsqA%2F2Ij68PQ%3D%3D';
const BASE_URL = 'https://apis.data.go.kr/1360000/VilageFcstInfoService_2.0/getUltraSrtNcst';

// DOM 요소들
const citySelect = document.getElementById('citySelect');
const searchBtn = document.getElementById('searchBtn');
const loading = document.getElementById('loading');
const weatherInfo = document.getElementById('weatherInfo');
const errorMessage = document.getElementById('errorMessage');

// 날씨 상태 매핑
const WEATHER_STATUS = {
    '1': { icon: 'fas fa-sun', desc: '맑음' },
    '3': { icon: 'fas fa-cloud-sun', desc: '구름많음' },
    '4': { icon: 'fas fa-cloud', desc: '흐림' }
};

const PRECIPITATION_TYPE = {
    '0': '없음',
    '1': '비',
    '2': '비/눈',
    '3': '눈',
    '5': '빗방울',
    '6': '빗방울눈날림',
    '7': '눈날림'
};

// 이벤트 리스너
searchBtn.addEventListener('click', handleSearch);
citySelect.addEventListener('change', handleCityChange);
citySelect.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        handleSearch();
    }
});

function handleCityChange() {
    if (citySelect.value) {
        searchBtn.style.background = 'linear-gradient(45deg, #28a745, #20c997)';
    } else {
        searchBtn.style.background = 'linear-gradient(45deg, #667eea, #764ba2)';
    }
}

function handleSearch() {
    const selectedCity = citySelect.value;
    
    if (!selectedCity) {
        showError('시/군을 선택해주세요.');
        return;
    }
    
    const coordinates = GRID_COORDINATES[selectedCity];
    if (!coordinates) {
        showError('선택된 지역의 좌표 정보를 찾을 수 없습니다.');
        return;
    }
    
    fetchWeatherData(selectedCity, coordinates);
}

async function fetchWeatherData(city, coordinates) {
    showLoading();
    
    try {
        const now = new Date();
        const baseDate = formatDate(now);
        let baseTime = formatTime(now);
        
        // 기상청 API는 매시간 40분 이후에 해당 시간의 데이터를 제공
        if (now.getMinutes() < 40) {
            now.setHours(now.getHours() - 1);
            baseTime = formatTime(now);
        }
        
        const url = `${BASE_URL}?serviceKey=${API_KEY}&pageNo=1&numOfRows=1000&dataType=JSON&base_date=${baseDate}&base_time=${baseTime}&nx=${coordinates.nx}&ny=${coordinates.ny}`;
        
        console.log('API 요청 URL:', url);
        
        const response = await fetch(url);
        const data = await response.json();
        
        console.log('API 응답:', data);
        
        if (data.response.header.resultCode === '00') {
            const items = data.response.body.items.item || [];
            displayWeatherData(city, items, now);
        } else {
            throw new Error(`API 오류: ${data.response.header.resultMsg}`);
        }
        
    } catch (error) {
        console.error('날씨 데이터 가져오기 실패:', error);
        showError('날씨 정보를 가져올 수 없습니다. 잠시 후 다시 시도해주세요.');
    } finally {
        hideLoading();
    }
}

function displayWeatherData(city, items, updateTime) {
    hideError();
    
    // 데이터 파싱
    const weatherData = parseWeatherData(items);
    
    // UI 업데이트
    document.getElementById('selectedCity').textContent = city;
    document.getElementById('currentTemp').textContent = weatherData.temperature || '--';
    document.getElementById('humidity').textContent = weatherData.humidity ? `${weatherData.humidity}%` : '--%';
    document.getElementById('windSpeed').textContent = weatherData.windSpeed ? `${weatherData.windSpeed} m/s` : '-- m/s';
    document.getElementById('precipitation').textContent = weatherData.precipitation ? `${weatherData.precipitation}%` : '--%';
    document.getElementById('updateTime').textContent = formatUpdateTime(updateTime);
    
    // 날씨 상태 아이콘 및 설명
    const weatherIcon = document.getElementById('weatherIcon');
    const weatherStatus = document.getElementById('weatherStatus');
    
    if (weatherData.skyCondition) {
        const skyInfo = WEATHER_STATUS[weatherData.skyCondition] || WEATHER_STATUS['1'];
        weatherIcon.className = skyInfo.icon;
        weatherStatus.textContent = skyInfo.desc;
        
        // 강수 타입 고려
        if (weatherData.precipitationType && weatherData.precipitationType !== '0') {
            const precipDesc = PRECIPITATION_TYPE[weatherData.precipitationType];
            weatherStatus.textContent = precipDesc;
            
            if (precipDesc.includes('비')) {
                weatherIcon.className = 'fas fa-cloud-rain';
            } else if (precipDesc.includes('눈')) {
                weatherIcon.className = 'fas fa-snowflake';
            }
        }
    }
    
    // 체감온도 계산 (간단한 공식 사용)
    const feelsLike = calculateFeelsLikeTemperature(weatherData.temperature, weatherData.humidity, weatherData.windSpeed);
    document.getElementById('feelsLike').textContent = feelsLike ? `${feelsLike}°C` : '--°C';
    
    // 날씨 정보 표시
    weatherInfo.classList.remove('hidden');
}

function parseWeatherData(items) {
    const data = {};
    
    items.forEach(item => {
        switch (item.category) {
            case 'T1H': // 기온
                data.temperature = Math.round(parseFloat(item.obsrValue));
                break;
            case 'REH': // 습도
                data.humidity = Math.round(parseFloat(item.obsrValue));
                break;
            case 'WSD': // 풍속
                data.windSpeed = parseFloat(item.obsrValue).toFixed(1);
                break;
            case 'SKY': // 하늘상태
                data.skyCondition = item.obsrValue;
                break;
            case 'PTY': // 강수형태
                data.precipitationType = item.obsrValue;
                break;
            case 'RN1': // 1시간 강수량
                data.precipitation = parseFloat(item.obsrValue) || 0;
                break;
        }
    });
    
    return data;
}

function calculateFeelsLikeTemperature(temp, humidity, windSpeed) {
    if (!temp || !humidity) return null;
    
    // 간단한 체감온도 계산 공식
    const windSpeedKmh = (windSpeed || 0) * 3.6;
    const feelsLike = temp + (0.33 * (humidity / 100) * 6.105 * Math.exp(17.27 * temp / (237.7 + temp))) - 0.70 * windSpeedKmh - 4.00;
    
    return Math.round(feelsLike);
}

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
}

function formatTime(date) {
    const hours = String(date.getHours()).padStart(2, '0');
    return `${hours}00`;
}

function formatUpdateTime(date) {
    const options = {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
    };
    return date.toLocaleString('ko-KR', options);
}

function showLoading() {
    loading.classList.remove('hidden');
    weatherInfo.classList.add('hidden');
    errorMessage.classList.add('hidden');
}

function hideLoading() {
    loading.classList.add('hidden');
}

function showError(message) {
    errorMessage.querySelector('p').textContent = message;
    errorMessage.classList.remove('hidden');
    weatherInfo.classList.add('hidden');
}

function hideError() {
    errorMessage.classList.add('hidden');
}

// 페이지 로드 시 안산시 자동 선택
window.addEventListener('load', () => {
    citySelect.value = '안산시';
    handleCityChange();
    handleSearch();
});
