import { act, cleanup, fireEvent, screen, waitFor } from '@testing-library/react';
import React from 'react';
import { TenderTable } from '../TenderTable';
import { reducer } from '../../../mocks/mockReducer';
import * as reactRedux from '../../../redux/hook';
import { Page, Tender, TenderStatusEnum } from '../../../model';
import { vi, type Mock } from 'vitest';

const tenderStore = {
  loading: false,
  allData: {
    page: 1,
    size: 10,
    total: 1,
    content: Array<Tender>({
      code: '1',
      name: 'BRT',
      startDate: '01-31-2021 00:00',
      endDate: '01-31-2022 00:00',
      status: TenderStatusEnum.CREATED,
    }),
  } as Page<Tender>,
  selected: {},
  pagination: {
    page: 1,
    tot: 10,
    force: false,
  },
};

describe('TenderTableTest', () => {
  const useSelectorSpy = vi.spyOn(reactRedux, 'useAppSelector');
  const useDispatchSpy = vi.spyOn(reactRedux, 'useAppDispatch');
  const mockDispatch = vi.fn();

  const mockingStore = (state: any) => {
    const reduxStore = {
      tender: state,
    };
    useSelectorSpy.mockImplementation((s: any) => s(reduxStore));
  };

  beforeEach(() => {
    useDispatchSpy.mockReturnValue(mockDispatch);
    mockingStore(tenderStore);
  });

  afterEach(() => {
    cleanup();
    useSelectorSpy.mockClear();
    useDispatchSpy.mockClear();
  });

  it('whenTendersAreRecovered', async () => {
    reducer(<TenderTable />);

    const grid = await screen.findByRole('grid');
    expect(grid).toBeInTheDocument();
  });

  it('whenChangedPageSize', async () => {
    mockingStore({
      ...tenderStore,
      allData: {
        ...tenderStore.allData,
        total: 30,
      },
    });
    const { container } = reducer(<TenderTable />);

    const combobox = container.querySelector('.MuiTablePagination-select') as HTMLElement;
    expect(combobox).toBeInTheDocument();

    fireEvent.mouseDown(combobox);

    const listbox = await screen.findByRole('listbox');
    expect(listbox).toBeInTheDocument();

    const options = screen.getAllByRole('option');
    expect(options[1]).toBeInTheDocument();
    expect(options[1].textContent).toEqual('25');

    await act(async () => {
      options[1].click();
    });
    await waitFor(() => {
      expect(mockDispatch).toHaveBeenCalledTimes(2)
      expect(mockDispatch).toHaveBeenCalledWith({
        payload: {
          ...tenderStore.pagination,
          page: 1,
          tot: 25,
        },
        type: 'tenderSlice/changeFilterTenders',
      });
    });
  });
});
