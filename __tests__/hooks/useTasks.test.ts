import { renderHook, act } from '@testing-library/react-native';
import { useTasks } from '../../src/hooks/useTasks';
import { supabase } from '../../src/lib/supabase';

// Mock Supabase
jest.mock('../../src/lib/supabase', () => ({
  supabase: {
    from: jest.fn(),
  }
}));

describe('useTasks Hook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('fetches tasks correctly', async () => {
    const mockData = [{ id: '1', title: 'Test Task' }];
    const selectMock = jest.fn().mockResolvedValue({ data: mockData, error: null });
    const orderMock = jest.fn().mockReturnValue({ select: selectMock });
    const eqMock = jest.fn().mockReturnValue({ order: orderMock });
    
    (supabase.from as jest.Mock).mockReturnValue({
      select: jest.fn().mockReturnValue({
        eq: eqMock
      })
    });

    const { result } = renderHook(() => useTasks());

    let tasks;
    await act(async () => {
      tasks = await result.current.fetchTasksByProject('proj-1');
    });

    expect(supabase.from).toHaveBeenCalledWith('tasks');
    expect(tasks).toEqual(mockData);
  });

  it('progresses task status', async () => {
    const updateMock = jest.fn().mockResolvedValue({ error: null });
    const eqMock = jest.fn().mockReturnValue({ select: jest.fn().mockReturnValue({ single: updateMock }) });
    
    (supabase.from as jest.Mock).mockReturnValue({
      update: jest.fn().mockReturnValue({
        eq: eqMock
      })
    });

    const { result } = renderHook(() => useTasks());

    let success;
    await act(async () => {
      success = await result.current.updateTaskStatus('task-1', 'in_progress');
    });

    expect(success).toBe(true);
    expect(supabase.from).toHaveBeenCalledWith('tasks');
  });
});
