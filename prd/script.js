// 模拟数据
const mockData = {
    customers: [
        {
            id: 1,
            name: '张三',
            phone: '138****1234',
            idCard: '3301**********1234',
            status: 'online',
            favorites: ['B1-1025', 'B2-2056'],
            subscription: 'B1-1025',
            registerTime: '2024-12-15 09:30:00'
        },
        {
            id: 2,
            name: '李四',
            phone: '139****5678',
            idCard: '3301**********5678',
            status: 'offline',
            favorites: ['B2-2078', 'B3-3012'],
            subscription: null,
            registerTime: '2024-12-15 10:15:00'
        },
        {
            id: 3,
            name: '王五',
            phone: '136****9012',
            idCard: '3301**********9012',
            status: 'online',
            favorites: ['B1-1056', 'B2-2089'],
            subscription: 'B2-2089',
            registerTime: '2024-12-15 11:20:00'
        },
        {
            id: 4,
            name: '赵六',
            phone: '137****3456',
            idCard: '3301**********3456',
            status: 'online',
            favorites: ['B1-1078'],
            subscription: null,
            registerTime: '2024-12-15 14:45:00'
        },
        {
            id: 5,
            name: '钱七',
            phone: '135****7890',
            idCard: '3301**********7890',
            status: 'offline',
            favorites: ['B3-3045', 'B1-1089'],
            subscription: 'B3-3045',
            registerTime: '2024-12-15 16:30:00'
        }
    ],
    
    subscriptions: [
        {
            id: 'SUB001',
            customerName: '张三',
            parkingSpot: 'B1-1025',
            subscriptionTime: '2024-12-16 10:05:30',
            status: 'confirmed',
            countdown: 0
        },
        {
            id: 'SUB002',
            customerName: '王五',
            parkingSpot: 'B2-2089',
            subscriptionTime: '2024-12-16 10:12:15',
            status: 'confirmed',
            countdown: 0
        },
        {
            id: 'SUB003',
            customerName: '钱七',
            parkingSpot: 'B3-3045',
            subscriptionTime: '2024-12-16 10:18:45',
            status: 'pending',
            countdown: 8
        },
        {
            id: 'SUB004',
            customerName: '孙八',
            parkingSpot: 'B1-1067',
            subscriptionTime: '2024-12-16 10:25:20',
            status: 'pending',
            countdown: 12
        }
    ],
    
    parkingSpots: {
        B1: generateParkingSpots(1001, 1089, [1005, 1015, 1025, 1067, 1089]),
        B2: generateParkingSpots(2001, 2100, [2089, 2078]),
        B3: generateParkingSpots(3001, 3100, Array.from({length: 80}, (_, i) => 3021 + i))
    }
};

// 生成车位数据
function generateParkingSpots(start, end, unavailableSpots) {
    const spots = [];
    const soldSpots = ['1025', '2089', '3045']; // 已售车位
    const reservedSpots = ['1067', '2078', '3012']; // 认购中车位
    
    for (let i = start; i <= end; i++) {
        const spotNumber = i.toString();
        let status = 'available';
        
        if (unavailableSpots.includes(i)) {
            status = 'unavailable';
        } else if (soldSpots.some(spot => spotNumber.includes(spot))) {
            status = 'sold';
        } else if (reservedSpots.some(spot => spotNumber.includes(spot))) {
            status = 'reserved';
        }
        
        spots.push({
            number: spotNumber,
            status: status,
            favorites: Math.floor(Math.random() * 10) + 1
        });
    }
    
    return spots;
}

// 页面切换
function showPage(pageId) {
    // 隐藏所有页面
    document.querySelectorAll('.page-content').forEach(page => {
        page.classList.add('d-none');
    });
    
    // 显示目标页面
    document.getElementById(pageId).classList.remove('d-none');
    
    // 更新导航状态
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });
    document.querySelector(`[data-page="${pageId.replace('Page', '')}"]`).classList.add('active');
}

// 登录功能
document.getElementById('loginForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    if (username === 'admin' && password === 'admin123') {
        document.getElementById('loginPage').classList.add('d-none');
        document.getElementById('mainApp').classList.remove('d-none');
        initDashboard();
        loadCustomers();
        initParkingMap();
        loadSubscriptions();
    } else {
        alert('用户名或密码错误！');
    }
});

// 退出登录
function logout() {
    document.getElementById('mainApp').classList.add('d-none');
    document.getElementById('loginPage').classList.remove('d-none');
}

// 导航点击事件
document.querySelectorAll('[data-page]').forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        const page = this.getAttribute('data-page');
        showPage(page + 'Page');
    });
});

// 初始化仪表板
function initDashboard() {
    // 确保Chart.js已加载
    if (typeof Chart === 'undefined') {
        console.error('Chart.js 未加载');
        return;
    }
    
    // 登录趋势图表
    const loginCanvas = document.getElementById('loginChart');
    if (loginCanvas) {
        // 检查并销毁已存在的图表实例
        const existingLoginChart = Chart.getChart('loginChart');
        if (existingLoginChart) {
            existingLoginChart.destroy();
        }
        
        const loginCtx = loginCanvas.getContext('2d');
        new Chart(loginCtx, {
            type: 'line',
            data: {
                labels: ['9:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'],
                datasets: [{
                    label: '登录用户数',
                    data: [12, 25, 45, 38, 52, 67, 89, 76],
                    borderColor: '#1890FF',
                    backgroundColor: 'rgba(24, 144, 255, 0.1)',
                    tension: 0.4,
                    fill: true
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        position: 'top'
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });
    }
    
    // 车位状态饼图
    const parkingCanvas = document.getElementById('parkingChart');
    if (parkingCanvas) {
        // 检查并销毁已存在的图表实例
        const existingParkingChart = Chart.getChart('parkingChart');
        if (existingParkingChart) {
            existingParkingChart.destroy();
        }
        
        const parkingCtx = parkingCanvas.getContext('2d');
        new Chart(parkingCtx, {
            type: 'doughnut',
            data: {
                labels: ['可售', '认购中', '已售', '不可售'],
                datasets: [{
                    data: [202, 15, 45, 87],
                    backgroundColor: ['#52C41A', '#ff85c0', '#F5222D', '#8C8C8C'],
                    borderWidth: 2,
                    borderColor: '#fff'
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            padding: 20,
                            usePointStyle: true
                        }
                    }
                }
            }
        });
    }
    
    // 实时活动更新
    setInterval(updateRealTimeActivity, 30000);
}

// 更新实时活动
function updateRealTimeActivity() {
    const activities = [
        { type: 'login', text: '用户 张三 刚刚登录系统', time: '刚刚' },
        { type: 'favorite', text: '用户 李四 收藏了车位 B1-1025', time: '2分钟前' },
        { type: 'subscription', text: '用户 王五 认购了车位 B2-2056', time: '5分钟前' }
    ];
    
    const container = document.getElementById('realTimeActivity');
    container.innerHTML = '';
    
    activities.forEach(activity => {
        const badgeClass = activity.type === 'login' ? 'bg-success' : 
                          activity.type === 'favorite' ? 'bg-warning' : 'bg-danger';
        
        container.innerHTML += `
            <div class="d-flex align-items-center mb-2">
                <span class="badge ${badgeClass} me-2">${activity.type === 'login' ? '登录' : activity.type === 'favorite' ? '收藏' : '认购'}</span>
                <span>${activity.text}</span>
                <small class="text-muted ms-auto">${activity.time}</small>
            </div>
        `;
    });
}

// 加载客户数据
function loadCustomers() {
    const tbody = document.getElementById('customersTableBody');
    tbody.innerHTML = '';
    
    mockData.customers.forEach(customer => {
        const statusBadge = customer.status === 'online' ? 
            '<span class="badge bg-success">在线</span>' : 
            '<span class="badge bg-secondary">离线</span>';
        
        const subscriptionStatus = customer.subscription ? 
            `<span class="badge bg-success">已认购 ${customer.subscription}</span>` : 
            '<span class="badge bg-warning">未认购</span>';
        
        tbody.innerHTML += `
            <tr>
                <td>${customer.name}</td>
                <td>${customer.phone}</td>
                <td>${customer.idCard}</td>
                <td>${statusBadge}</td>
                <td>
                    <span class="badge bg-info">${customer.favorites.length}</span>
                    <small class="text-muted ms-1">${customer.favorites.join(', ')}</small>
                </td>
                <td>${subscriptionStatus}</td>
                <td>${customer.registerTime}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="viewCustomer(${customer.id})">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-warning" onclick="editCustomer(${customer.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                </td>
            </tr>
        `;
    });
}

// 筛选客户
function filterCustomers() {
    const searchTerm = document.getElementById('customerSearch').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;
    const subscriptionFilter = document.getElementById('subscriptionFilter').value;
    
    let filteredCustomers = mockData.customers;
    
    if (searchTerm) {
        filteredCustomers = filteredCustomers.filter(customer => 
            customer.name.toLowerCase().includes(searchTerm) || 
            customer.phone.includes(searchTerm)
        );
    }
    
    if (statusFilter) {
        filteredCustomers = filteredCustomers.filter(customer => 
            customer.status === statusFilter
        );
    }
    
    if (subscriptionFilter) {
        if (subscriptionFilter === 'subscribed') {
            filteredCustomers = filteredCustomers.filter(customer => customer.subscription);
        } else if (subscriptionFilter === 'not_subscribed') {
            filteredCustomers = filteredCustomers.filter(customer => !customer.subscription);
        }
    }
    
    // 重新渲染表格
    const tbody = document.getElementById('customersTableBody');
    tbody.innerHTML = '';
    
    filteredCustomers.forEach(customer => {
        const statusBadge = customer.status === 'online' ? 
            '<span class="badge bg-success">在线</span>' : 
            '<span class="badge bg-secondary">离线</span>';
        
        const subscriptionStatus = customer.subscription ? 
            `<span class="badge bg-success">已认购 ${customer.subscription}</span>` : 
            '<span class="badge bg-warning">未认购</span>';
        
        tbody.innerHTML += `
            <tr>
                <td>${customer.name}</td>
                <td>${customer.phone}</td>
                <td>${customer.idCard}</td>
                <td>${statusBadge}</td>
                <td>
                    <span class="badge bg-info">${customer.favorites.length}</span>
                    <small class="text-muted ms-1">${customer.favorites.join(', ')}</small>
                </td>
                <td>${subscriptionStatus}</td>
                <td>${customer.registerTime}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="viewCustomer(${customer.id})">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-warning" onclick="editCustomer(${customer.id})">
                        <i class="fas fa-edit"></i>
                    </button>
                </td>
            </tr>
        `;
    });
}

// 初始化车位地图
function initParkingMap() {
    showFloor('B1');
}

// 显示楼层
function showFloor(floor) {
    // 更新按钮状态
    document.querySelectorAll('.btn-group .btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    const parkingMap = document.getElementById('parkingMap');
    const spots = mockData.parkingSpots[floor];
    
    parkingMap.innerHTML = '';
    
    // 创建车位网格
    const grid = document.createElement('div');
    grid.style.display = 'grid';
    grid.style.gridTemplateColumns = 'repeat(10, 1fr)';
    grid.style.gap = '4px';
    grid.style.maxWidth = '800px';
    
    spots.forEach(spot => {
        const spotElement = document.createElement('div');
        spotElement.className = `parking-spot spot-${spot.status}`;
        spotElement.textContent = spot.number.slice(-2);
        spotElement.title = `车位 ${spot.number} - 收藏 ${spot.favorites} 次`;
        spotElement.onclick = () => showParkingDetail(spot);
        
        grid.appendChild(spotElement);
    });
    
    parkingMap.appendChild(grid);
}

// 显示车位详情
function showParkingDetail(spot) {
    const modal = new bootstrap.Modal(document.getElementById('parkingDetailModal'));
    const content = document.getElementById('parkingDetailContent');
    
    const statusText = {
        'available': '可售',
        'reserved': '认购中',
        'sold': '已售',
        'unavailable': '不可售'
    };
    
    content.innerHTML = `
        <div class="row">
            <div class="col-md-6">
                <h6>车位信息</h6>
                <p><strong>车位编号：</strong>${spot.number}</p>
                <p><strong>状态：</strong><span class="badge bg-${spot.status === 'available' ? 'success' : spot.status === 'reserved' ? 'warning' : spot.status === 'sold' ? 'danger' : 'secondary'}">${statusText[spot.status]}</span></p>
                <p><strong>收藏次数：</strong>${spot.favorites}</p>
            </div>
            <div class="col-md-6">
                <h6>操作记录</h6>
                <div class="timeline">
                    <div class="timeline-item">
                        <small class="text-muted">2024-12-16 10:30</small>
                        <p class="mb-1">车位状态更新为${statusText[spot.status]}</p>
                    </div>
                    <div class="timeline-item">
                        <small class="text-muted">2024-12-15 14:20</small>
                        <p class="mb-1">用户张三收藏了此车位</p>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    modal.show();
}

// 加载认购数据
function loadSubscriptions() {
    const tbody = document.getElementById('subscriptionsTableBody');
    tbody.innerHTML = '';
    
    mockData.subscriptions.forEach(sub => {
        const statusBadge = sub.status === 'confirmed' ? 
            '<span class="badge bg-success">已确认</span>' : 
            '<span class="badge bg-warning">待确认</span>';
        
        const countdownText = sub.countdown > 0 ? 
            `<span class="text-danger">${sub.countdown}秒</span>` : 
            '<span class="text-muted">-</span>';
        
        tbody.innerHTML += `
            <tr>
                <td>${sub.id}</td>
                <td>${sub.customerName}</td>
                <td>${sub.parkingSpot}</td>
                <td>${sub.subscriptionTime}</td>
                <td>${statusBadge}</td>
                <td>${countdownText}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary" onclick="viewSubscription('${sub.id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                    ${sub.status === 'pending' ? 
                        '<button class="btn btn-sm btn-outline-danger" onclick="cancelSubscription(\'' + sub.id + '\')"><i class="fas fa-times"></i></button>' : 
                        ''
                    }
                </td>
            </tr>
        `;
    });
    
    // 生成认购时间线
    generateSubscriptionTimeline();
}

// 生成认购时间线
function generateSubscriptionTimeline() {
    const timeline = document.getElementById('subscriptionTimeline');
    timeline.innerHTML = '';
    
    const timelineData = [
        { time: '10:05:30', event: '张三认购车位B1-1025', status: 'success' },
        { time: '10:12:15', event: '王五认购车位B2-2089', status: 'success' },
        { time: '10:18:45', event: '钱七认购车位B3-3045', status: 'pending' },
        { time: '10:25:20', event: '孙八认购车位B1-1067', status: 'pending' }
    ];
    
    timelineData.forEach((item, index) => {
        const timelineItem = document.createElement('div');
        timelineItem.className = 'd-flex align-items-center mb-3';
        
        const statusIcon = item.status === 'success' ? 
            '<i class="fas fa-check-circle text-success me-3"></i>' : 
            '<i class="fas fa-clock text-warning me-3"></i>';
        
        timelineItem.innerHTML = `
            ${statusIcon}
            <div class="flex-grow-1">
                <div class="fw-bold">${item.event}</div>
                <small class="text-muted">${item.time}</small>
            </div>
        `;
        
        timeline.appendChild(timelineItem);
    });
}

// 客户操作函数
function viewCustomer(id) {
    const customer = mockData.customers.find(c => c.id === id);
    alert(`查看客户：${customer.name}\n手机：${customer.phone}\n状态：${customer.status}`);
}

function editCustomer(id) {
    alert(`编辑客户 ID: ${id}`);
}

// 认购操作函数
function viewSubscription(id) {
    const subscription = mockData.subscriptions.find(s => s.id === id);
    alert(`查看认购：${subscription.id}\n客户：${subscription.customerName}\n车位：${subscription.parkingSpot}`);
}

function cancelSubscription(id) {
    if (confirm('确定要取消这个认购吗？')) {
        const subscription = mockData.subscriptions.find(s => s.id === id);
        subscription.status = 'cancelled';
        loadSubscriptions();
        alert('认购已取消');
    }
}

// 倒计时更新
setInterval(() => {
    mockData.subscriptions.forEach(sub => {
        if (sub.status === 'pending' && sub.countdown > 0) {
            sub.countdown--;
            if (sub.countdown === 0) {
                sub.status = 'expired';
            }
        }
    });
    
    // 如果当前在认购管理页面，更新显示
    if (!document.getElementById('subscriptionsPage').classList.contains('d-none')) {
        loadSubscriptions();
    }
}, 1000);

// 搜索功能
document.getElementById('customerSearch').addEventListener('input', filterCustomers);
document.getElementById('statusFilter').addEventListener('change', filterCustomers);
document.getElementById('subscriptionFilter').addEventListener('change', filterCustomers);

// 批量导入功能
let selectedFile = null;
let importResults = {
    success: 0,
    skip: 0,
    error: 0,
    errors: []
};

// 初始化批量导入功能
function initBatchImport() {
    const fileInput = document.getElementById('fileInput');
    const uploadArea = document.getElementById('uploadArea');
    const downloadTemplate = document.getElementById('downloadTemplate');
    const startImportBtn = document.getElementById('startImportBtn');
    
    // 文件选择事件
    fileInput.addEventListener('change', handleFileSelect);
    
    // 拖拽上传
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleFileDrop);
    
    // 下载模板
    downloadTemplate.addEventListener('click', downloadImportTemplate);
    
    // 开始导入
    startImportBtn.addEventListener('click', startBatchImport);
    
    // 模态框重置
    document.getElementById('batchImportModal').addEventListener('hidden.bs.modal', resetImportModal);
}

// 处理文件选择
function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) {
        validateAndShowFile(file);
    }
}

// 处理拖拽
function handleDragOver(event) {
    event.preventDefault();
    event.currentTarget.classList.add('dragover');
}

function handleDragLeave(event) {
    event.currentTarget.classList.remove('dragover');
}

function handleFileDrop(event) {
    event.preventDefault();
    event.currentTarget.classList.remove('dragover');
    
    const files = event.dataTransfer.files;
    if (files.length > 0) {
        validateAndShowFile(files[0]);
    }
}

// 验证并显示文件信息
function validateAndShowFile(file) {
    const allowedTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // .xlsx
        'text/csv' // .csv
    ];
    
    const maxSize = 10 * 1024 * 1024; // 10MB
    
    // 验证文件类型
    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(xlsx|csv)$/i)) {
        alert('请选择Excel (.xlsx) 或 CSV (.csv) 格式的文件');
        return;
    }
    
    // 验证文件大小
    if (file.size > maxSize) {
        alert('文件大小不能超过 10MB');
        return;
    }
    
    selectedFile = file;
    
    // 显示文件信息
    document.getElementById('fileName').textContent = file.name;
    document.getElementById('fileSize').textContent = formatFileSize(file.size);
    document.getElementById('fileInfo').classList.remove('d-none');
    
    // 显示开始导入按钮
    document.getElementById('startImportBtn').classList.remove('d-none');
}

// 格式化文件大小
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// 下载导入模板
function downloadImportTemplate(event) {
    event.preventDefault();
    
    // 创建CSV模板内容
    const csvContent = '姓名,手机号,身份证号,备注\n张三,13800138000,330102199001011234,VIP客户\n李四,13900139000,330102199002022345,普通客户';
    
    // 创建下载链接
    const blob = new Blob(['\ufeff' + csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', '客户导入模板.csv');
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// 开始批量导入
function startBatchImport() {
    if (!selectedFile) {
        alert('请先选择文件');
        return;
    }
    
    // 切换到步骤2
    showImportStep(2);
    
    // 模拟文件读取和导入过程
    simulateImportProcess();
}

// 显示导入步骤
function showImportStep(step) {
    // 隐藏所有步骤
    document.querySelectorAll('.import-step').forEach(el => el.classList.add('d-none'));
    
    // 显示当前步骤
    document.getElementById(`importStep${step}`).classList.remove('d-none');
    
    // 更新步骤指示器
    document.querySelectorAll('.step-item').forEach((el, index) => {
        el.classList.remove('active', 'completed');
        if (index + 1 < step) {
            el.classList.add('completed');
        } else if (index + 1 === step) {
            el.classList.add('active');
        }
    });
    
    // 更新按钮状态
    const cancelBtn = document.getElementById('cancelBtn');
    const startImportBtn = document.getElementById('startImportBtn');
    const finishBtn = document.getElementById('finishBtn');
    
    if (step === 1) {
        cancelBtn.textContent = '取消';
        startImportBtn.classList.add('d-none');
        finishBtn.classList.add('d-none');
    } else if (step === 2) {
        cancelBtn.textContent = '取消';
        startImportBtn.classList.add('d-none');
        finishBtn.classList.add('d-none');
    } else if (step === 3) {
        cancelBtn.classList.add('d-none');
        startImportBtn.classList.add('d-none');
        finishBtn.classList.remove('d-none');
    }
}

// 模拟导入过程
function simulateImportProcess() {
    const progressBar = document.getElementById('importProgress');
    const statusText = document.getElementById('importStatus');
    
    let progress = 0;
    const totalSteps = 100;
    
    // 重置结果
    importResults = {
        success: 0,
        skip: 0,
        error: 0,
        errors: []
    };
    
    const interval = setInterval(() => {
        progress += Math.random() * 10;
        
        if (progress >= totalSteps) {
            progress = totalSteps;
            clearInterval(interval);
            
            // 模拟导入结果
            generateMockImportResults();
            
            // 显示结果
            setTimeout(() => {
                showImportResults();
                showImportStep(3);
            }, 500);
        }
        
        progressBar.style.width = progress + '%';
        
        // 更新状态文本
        if (progress < 30) {
            statusText.textContent = '正在读取文件...';
        } else if (progress < 60) {
            statusText.textContent = '正在验证数据...';
        } else if (progress < 90) {
            statusText.textContent = '正在导入客户...';
        } else {
            statusText.textContent = '导入完成，正在生成报告...';
        }
    }, 200);
}

// 生成模拟导入结果
function generateMockImportResults() {
    // 模拟导入结果
    const totalRecords = Math.floor(Math.random() * 50) + 10; // 10-60条记录
    
    importResults.success = Math.floor(totalRecords * 0.8); // 80%成功
    importResults.skip = Math.floor(totalRecords * 0.1); // 10%跳过
    importResults.error = totalRecords - importResults.success - importResults.skip; // 剩余为错误
    
    // 生成错误信息
    if (importResults.error > 0) {
        importResults.errors = [
            '第3行：手机号格式不正确',
            '第7行：身份证号长度不符合要求',
            '第12行：姓名不能为空'
        ].slice(0, importResults.error);
    }
}

// 显示导入结果
function showImportResults() {
    document.getElementById('successCount').textContent = importResults.success;
    document.getElementById('skipCount').textContent = importResults.skip;
    document.getElementById('errorCount').textContent = importResults.error;
    
    // 设置结果图标和标题
    const resultIcon = document.getElementById('importResultIcon');
    const resultTitle = document.getElementById('importResultTitle');
    
    if (importResults.error === 0) {
        resultIcon.innerHTML = '<i class="fas fa-check-circle fa-4x text-success mb-3"></i>';
        resultTitle.textContent = '导入成功！';
        resultTitle.className = 'text-success';
    } else {
        resultIcon.innerHTML = '<i class="fas fa-exclamation-triangle fa-4x text-warning mb-3"></i>';
        resultTitle.textContent = '导入完成，但有部分错误';
        resultTitle.className = 'text-warning';
    }
    
    // 显示错误详情
    if (importResults.errors.length > 0) {
        const errorList = document.getElementById('errorList');
        errorList.innerHTML = importResults.errors.map(error => `<li>${error}</li>`).join('');
        document.getElementById('errorDetails').classList.remove('d-none');
    }
    
    // 更新客户列表（模拟添加新客户）
    if (importResults.success > 0) {
        addMockCustomers(importResults.success);
        loadCustomers(); // 刷新客户列表
    }
}

// 添加模拟客户数据
function addMockCustomers(count) {
    const names = ['赵钱', '孙李', '周吴', '郑王', '冯陈', '褚卫', '蒋沈', '韩杨'];
    const currentId = Math.max(...mockData.customers.map(c => c.id)) + 1;
    
    for (let i = 0; i < count; i++) {
        const name = names[i % names.length] + (Math.floor(Math.random() * 100) + 1);
        const phone = '1' + Math.floor(Math.random() * 9000000000 + 1000000000);
        const idCard = '3301' + Math.floor(Math.random() * 100000000000000);
        
        mockData.customers.push({
            id: currentId + i,
            name: name,
            phone: phone.substring(0, 3) + '****' + phone.substring(7),
            idCard: idCard.substring(0, 4) + '**********' + idCard.substring(14),
            status: Math.random() > 0.5 ? 'online' : 'offline',
            favorites: [],
            subscription: null,
            registerTime: new Date().toLocaleString('zh-CN')
        });
    }
}

// 重置导入模态框
function resetImportModal() {
    selectedFile = null;
    
    // 重置文件输入
    document.getElementById('fileInput').value = '';
    document.getElementById('fileInfo').classList.add('d-none');
    
    // 重置进度条
    document.getElementById('importProgress').style.width = '0%';
    document.getElementById('importStatus').textContent = '准备导入...';
    
    // 重置结果
    document.getElementById('errorDetails').classList.add('d-none');
    
    // 显示第一步
    showImportStep(1);
}

// 页面加载完成后的初始化
document.addEventListener('DOMContentLoaded', function() {
    // 默认显示登录页面
    console.log('恒兆公馆车位开盘管理系统已加载');
    
    // 初始化批量导入功能
    initBatchImport();
});