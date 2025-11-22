import {useState, useEffect} from 'react';

export default function Dashboard() {
    const [kpis, setKpis] = useState({
        totalProducts: 0,
        lowStockItems: 0,
        pendingReceipts: 0,
        pendingDeilvers: 0,
        scheduledTransfers: 0
    });

    useEffect(() => {
        fetchKPIs();
}, []);

const fetchKPIs = async () => {
    try {
        const response = await fetch('/api/dashboard/kpis');
        const data = await response.json();
        setKpis(data);
    } catch (error) {
        console.error('Error fetching KPIs:', error);
    }
};

    return (
        <div className='p-6'>
            <h1 className='text-2xl font-bold mb-6'>Inventory Dashboard</h1>

            <div className='grid grid-cols-1 md:grid-cols-5 gap-4 mb-6'>
                <div className='bg-white p-4 rounded-lg shadow'>
                    <h3 className='text-lg font-semibold'>Total Products</h3>
                    <p className='text-2xl'>{kpis.totalProducts}</p>
                </div>
                <div className='bg-yellow-50 p-4 rounded-lg shadow'>
                    <h3 className='text-lg font-semibold'>Low Stock</h3>
                    <p className='text-2xl'>{kpis.lowStockItems}</p>
                </div>
                <div className='bg-yellow-50 p-4 rounded-lg shadow'>
                    <h3 className='text-lg font-semibold'>Pending Receipts</h3>
                    <p className='text-2xl'>{kpis.pendingReceipts}</p>
                </div>
                <div className='bg-yellow-50 p-4 rounded-lg shadow'>
                    <h3 className='text-lg font-semibold'>Pending Deliveries</h3>
                    <p className='text-2xl'>{kpis.pendingDeilvers}</p>
                </div>
                <div className='bg-yellow-50 p-4 rounded-lg shadow'>
                    <h3 className='text-lg font-semibold'>Scheduled Transfers</h3>
                    <p className='text-2xl'>{kpis.scheduledTransfers}</p>
                </div>
            </div>

            <div className='bg-white p-4 rounded-lg shadow'>
                <h2 className='text-xl font-semibold mb-4'>Recent Activites</h2>
            </div>
        </div>
    );
}